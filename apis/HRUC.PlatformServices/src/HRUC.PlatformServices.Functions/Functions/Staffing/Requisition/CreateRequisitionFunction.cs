using System.Diagnostics;
using System.Text.Json;
using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Models;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.Requisition;

/// <summary>
/// POST /api/requisitions
///
/// Creates a new staffing requisition in [staffing].[StaffingRequest].
/// RequesterPrincipalId is read from the X-User-Id header when present.
/// If the header is absent or zero the principal is resolved by email via IUserDetailService.
/// After successful creation, a notification is sent via INotificationService (failures are logged, never surface to the caller).
///
/// Request body: CreateRequisitionPayload (JSON)
/// Response:
///   Created:          201 { "success": true, "data": { "staffingRequestId": 123 } }
///   Validation error: 400 { "success": false, "message": "..." }
///   Server error:     500 { "success": false, "message": "Unable to create requisition." }
/// </summary>
public sealed class CreateRequisitionFunction
{
    private readonly IRequisitionService       _service;
    private readonly IUserDetailService        _userDetailService;
    private readonly INotificationService      _notificationService;
    private readonly IInAppNotificationService _inAppNotificationService;
    private readonly IEventLogService          _eventLogService;
    private readonly IConfiguration            _configuration;
    private readonly ILogger<CreateRequisitionFunction> _logger;

    public CreateRequisitionFunction(
        IRequisitionService service,
        IUserDetailService userDetailService,
        INotificationService notificationService,
        IInAppNotificationService inAppNotificationService,
        IEventLogService eventLogService,
        IConfiguration configuration,
        ILogger<CreateRequisitionFunction> logger)
    {
        _service                  = service;
        _userDetailService        = userDetailService;
        _notificationService      = notificationService;
        _inAppNotificationService = inAppNotificationService;
        _eventLogService          = eventLogService;
        _configuration            = configuration;
        _logger                   = logger;
    }

    [Function(nameof(CreateRequisition))]
    public async Task<IActionResult> CreateRequisition(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "requisitions")] HttpRequest req)
    {
        var email     = req.Headers["X-User-Email"].FirstOrDefault() ?? string.Empty;
        var userIdStr = req.Headers["X-User-Id"].FirstOrDefault() ?? string.Empty;

        // Prefer the header value; fall back to a DB lookup by email when it is absent or zero.
        if (!int.TryParse(userIdStr, out var principalId) || principalId <= 0)
        {
            if (string.IsNullOrWhiteSpace(email))
                return ApiResults.BadRequest("X-User-Email header is required. Please sign in again.");

            _logger.LogDebug("X-User-Id not supplied for {Email}; resolving from DB.", email);
            var detail = await _userDetailService.GetByEmailAsync(email);
            principalId = detail.FirstOrDefault()?.UserId ?? 0;

            if (principalId <= 0)
                return ApiResults.BadRequest($"User '{email}' was not found. Please contact the administrator.");
        }

        CreateRequisitionPayload? payload;
        try
        {
            payload = await req.ReadFromJsonAsync<CreateRequisitionPayload>(
                cancellationToken: req.HttpContext.RequestAborted);

            if (payload is null)
                return ApiResults.BadRequest("Request body is required.");
        }
        catch (JsonException ex)
        {
            _logger.LogWarning("Malformed JSON in requisition body: {Message}", ex.Message);
            return ApiResults.BadRequest("Invalid request format.");
        }

        var sw            = Stopwatch.StartNew();
        var correlationId = Guid.NewGuid().ToString();
        var traceId       = Activity.Current?.TraceId.ToString() ?? Guid.NewGuid().ToString("N");
        var appName       = _configuration["EventLog:ApplicationName"] ?? "TemporaryStaffing";
        var serviceName   = _configuration["EventLog:ServiceName"]     ?? "StaffingApi";
        var environment   = _configuration["EventLog:Environment"]     ?? "dev";

        try
        {
            _logger.LogInformation("CreateRequisition by {Email} (principalId={PrincipalId}).", email, principalId);
            var result    = await _service.CreateAsync(principalId, payload);
            var subjectId = result.RequestNumber;
            sw.Stop();

            if (!string.IsNullOrWhiteSpace(email))
            {
                List<UserDetail> approvers;
                try
                {
                    approvers = (await _userDetailService.GetApproversAsync()).ToList();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to load approvers for request {RequestId}. Notifications skipped.", subjectId);
                    approvers = [];
                }

                if (approvers.Count > 0)
                {
                    try
                    {
                        await _notificationService.SendSubmissionNotificationAsync(
                            new RequisitionSubmittedEvent
                            {
                                RequestNumber  = subjectId,
                                RequestId      = result.StaffingRequestId,
                                RequesterEmail = email,
                                RequesterName  = result.RequesterName,
                                DepartmentName = payload.DepartmentName ?? string.Empty,
                                College        = payload.College        ?? string.Empty,
                            }, approvers, email,
                            req.HttpContext.RequestAborted);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Email notification failed for request {RequestId}.", subjectId);
                    }

                    try
                    {
                        await _inAppNotificationService.FanOutToApproversAsync(
                            approvers, (long)result.StaffingRequestId, subjectId, req.HttpContext.RequestAborted);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "In-app notification fan-out failed for request {RequestId}.", subjectId);
                    }
                }
            }

            _ = _eventLogService.LogEventAsync(new EventLogPayload
            {
                ApplicationName = appName,
                ServiceName     = serviceName,
                Component       = "RequisitionService",
                Environment     = environment,
                EventType       = "Staffing.RequestCreated",
                EventCategory   = "Audit",
                Severity        = "Information",
                CorrelationId   = correlationId,
                TraceId         = traceId,
                OperationName   = "CreateRequisition",
                Outcome         = "Succeeded",
                StatusCode      = 201,
                DurationMs      = sw.ElapsedMilliseconds,
                ActorId         = email,
                SubjectType     = "StaffingRequest",
                SubjectId       = subjectId,
                SourceSystem    = "HRUC.Staffing",
                TargetSystem    = string.Empty,
                Message         = "Staffing request created",
                Properties      = new Dictionary<string, object?>
                {
                    ["staffingRequestId"] = result.StaffingRequestId,
                    ["requesterEmail"]    = email,
                    ["newStatus"]         = "Submitted",
                },
                Extensions = new Dictionary<string, object?>
                {
                    ["department"] = payload.DepartmentName ?? string.Empty,
                },
                Tags    = ["staffing", "create", "audit"],
                IsAudit = true,
            }, req.HttpContext.RequestAborted);

            return ApiResults.Created(new { staffingRequestId = result.StaffingRequestId, requestNumber = result.RequestNumber });
        }
        catch (ArgumentException ex)
        {
            sw.Stop();
            _ = _eventLogService.LogEventAsync(new EventLogPayload
            {
                ApplicationName = appName,
                ServiceName     = serviceName,
                Component       = "RequisitionService",
                Environment     = environment,
                EventType       = "Staffing.RequestCreated",
                EventCategory   = "Audit",
                Severity        = "Warning",
                CorrelationId   = correlationId,
                TraceId         = traceId,
                OperationName   = "CreateRequisition",
                Outcome         = "ValidationFailed",
                StatusCode      = 400,
                DurationMs      = sw.ElapsedMilliseconds,
                ActorId         = email,
                SubjectType     = "StaffingRequest",
                SubjectId       = string.Empty,
                SourceSystem    = "HRUC.Staffing",
                TargetSystem    = string.Empty,
                Message         = ex.Message,
                Tags            = ["staffing", "create", "validation"],
                IsAudit         = false,
            }, req.HttpContext.RequestAborted);

            return ApiResults.BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            sw.Stop();
            _logger.LogError(ex, "Failed to create requisition for {Email}.", email);

            _ = _eventLogService.LogEventAsync(new EventLogPayload
            {
                ApplicationName = appName,
                ServiceName     = serviceName,
                Component       = "RequisitionService",
                Environment     = environment,
                EventType       = "Staffing.RequestCreated",
                EventCategory   = "Audit",
                Severity        = "Error",
                CorrelationId   = correlationId,
                TraceId         = traceId,
                OperationName   = "CreateRequisition",
                Outcome         = "Failed",
                StatusCode      = 500,
                DurationMs      = sw.ElapsedMilliseconds,
                ActorId         = email,
                SubjectType     = "StaffingRequest",
                SubjectId       = string.Empty,
                SourceSystem    = "HRUC.Staffing",
                TargetSystem    = string.Empty,
                Message         = "Internal error creating staffing request",
                Tags            = ["staffing", "create", "error"],
                IsAudit         = false,
            }, req.HttpContext.RequestAborted);

            return ApiResults.InternalError("Unable to create requisition.");
        }
    }
}
