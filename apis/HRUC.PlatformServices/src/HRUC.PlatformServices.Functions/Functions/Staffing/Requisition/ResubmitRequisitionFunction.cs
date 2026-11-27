using System.Text.Json;
using HRUC.PlatformServices.Functions.Extensions;
using HRUC.PlatformServices.Functions.Security;
using HRUC.PlatformServices.Functions.Services.Storage;
using HRUC.Staffing.Models;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.Requisition;

/// <summary>
/// POST /api/requisitions/{id}/resubmit
///
/// Updates an existing staffing requisition back to Submitted status and inserts a
/// StaffingRequestStatusHistory row.  The requester principal is validated against the
/// existing record inside the stored procedure — an attempt to resubmit another user's
/// request returns 403.
///
/// Request body: CreateRequisitionPayload (same shape as POST /api/requisitions)
/// Response:
///   OK:               200 { "success": true, "data": { "staffingRequestId": 123, "requestNumber": "TSR-00123" } }
///   Validation error: 400 { "success": false, "message": "..." }
///   Not found / auth: 403 { "success": false, "message": "..." }
///   Server error:     500 { "success": false, "message": "Unable to resubmit requisition." }
/// </summary>
public sealed class ResubmitRequisitionFunction
{
    private readonly IRequisitionService       _service;
    private readonly IUserDetailService        _userDetailService;
    private readonly INotificationService      _notificationService;
    private readonly IInAppNotificationService _inAppNotificationService;
    private readonly IBlobStorageService        _blobStorageService;
    private readonly ILogger<ResubmitRequisitionFunction> _logger;

    public ResubmitRequisitionFunction(
        IRequisitionService service,
        IUserDetailService userDetailService,
        INotificationService notificationService,
        IInAppNotificationService inAppNotificationService,
        IBlobStorageService blobStorageService,
        ILogger<ResubmitRequisitionFunction> logger)
    {
        _service                  = service;
        _userDetailService        = userDetailService;
        _notificationService      = notificationService;
        _inAppNotificationService = inAppNotificationService;
        _blobStorageService        = blobStorageService;
        _logger                   = logger;
    }

    [Function(nameof(ResubmitRequisition))]
    public async Task<IActionResult> ResubmitRequisition(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "requisitions/{id}/resubmit")] HttpRequest req,
        string id)
    {
        if (!int.TryParse(id, out var staffingRequestId) || staffingRequestId <= 0)
            return ApiResults.BadRequest("Invalid request ID.");

        var email     = req.Headers["X-User-Email"].FirstOrDefault() ?? string.Empty;
        var userIdStr = req.Headers["X-User-Id"].FirstOrDefault() ?? string.Empty;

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
            _logger.LogWarning("Malformed JSON in resubmit body: {Message}", ex.Message);
            return ApiResults.BadRequest("Invalid request format.");
        }

        try
        {
            if (!string.IsNullOrWhiteSpace(payload.AttachmentPath))
            {
                if (CallerIdentity.GetObjectId(req) is not { } uploaderId)
                    return ApiResults.Unauthorized();

                var ct = req.HttpContext.RequestAborted;
                var uploaderPrincipalId = await _userDetailService.GetActiveUserIdAsync(uploaderId, CallerIdentity.GetEmail(req), ct);
                if (uploaderPrincipalId != principalId)
                    return ApiResults.Forbidden();

                payload.AttachmentPath = await _blobStorageService.GetOwnedAttachmentPathAsync(
                    payload.AttachmentPath, uploaderId, ct);
                if (payload.AttachmentPath is null)
                    return ApiResults.BadRequest("Upload the business justification document again before resubmitting.");
            }

            _logger.LogInformation(
                "ResubmitRequisition {StaffingRequestId} by {Email} (principalId={PrincipalId}).",
                staffingRequestId, email, principalId);

            var result = await _service.ResubmitAsync(staffingRequestId, principalId, payload);

            if (!string.IsNullOrWhiteSpace(email))
            {
                List<UserDetail> approvers;
                try
                {
                    approvers = (await _userDetailService.GetApproversAsync()).ToList();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to load approvers for resubmit {RequestId}. Notifications skipped.", result.RequestNumber);
                    approvers = [];
                }

                if (approvers.Count > 0)
                {
                    try
                    {
                        await _notificationService.SendSubmissionNotificationAsync(
                            new RequisitionSubmittedEvent
                            {
                                RequestNumber  = result.RequestNumber,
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
                        _logger.LogError(ex, "Email notification failed for resubmit {RequestId}.", result.RequestNumber);
                    }

                    try
                    {
                        await _inAppNotificationService.FanOutToApproversAsync(
                            approvers, (long)result.StaffingRequestId, result.RequestNumber, req.HttpContext.RequestAborted);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "In-app notification fan-out failed for resubmit {RequestId}.", result.RequestNumber);
                    }
                }
            }

            return ApiResults.Ok(new { staffingRequestId = result.StaffingRequestId, requestNumber = result.RequestNumber });
        }
        catch (ArgumentException ex)
        {
            return ApiResults.BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to resubmit requisition {StaffingRequestId} for {Email}.", staffingRequestId, email);
            return ApiResults.InternalError("Unable to resubmit requisition.");
        }
    }
}
