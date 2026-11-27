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
/// POST /api/requisitions/{id}/finance-decision
///
/// Records a Finance Reviewer decision (Approve / Return / Reject / Out of Budget)
/// against an existing staffing request.
///
/// Headers:
///   X-User-Id    — SecurityPrincipalId of the Finance Reviewer (required)
///   X-User-Email — used as fallback to resolve the principal when X-User-Id is absent
///
/// Response:
///   201: { "success": true,  "data": { "approvalId": 123 } }
///   400: { "success": false, "message": "..." }
///   500: { "success": false, "message": "Unable to record Finance decision." }
/// </summary>
public sealed class RecordFinanceDecisionFunction
{
    private readonly IFinanceDecisionService      _service;
    private readonly IUserDetailService           _userDetailService;
    private readonly IInAppNotificationService    _notificationService;
    private readonly INotificationService         _emailNotificationService;
    private readonly IConfiguration              _configuration;
    private readonly ILogger<RecordFinanceDecisionFunction> _logger;

    public RecordFinanceDecisionFunction(
        IFinanceDecisionService   service,
        IUserDetailService        userDetailService,
        IInAppNotificationService notificationService,
        INotificationService      emailNotificationService,
        IConfiguration            configuration,
        ILogger<RecordFinanceDecisionFunction> logger)
    {
        _service                  = service;
        _userDetailService        = userDetailService;
        _notificationService      = notificationService;
        _emailNotificationService = emailNotificationService;
        _configuration            = configuration;
        _logger                   = logger;
    }

    [Function(nameof(RecordFinanceDecision))]
    public async Task<IActionResult> RecordFinanceDecision(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "requisitions/{id:long}/finance-decision")] HttpRequest req,
        long id)
    {
        var email     = req.Headers["X-User-Email"].FirstOrDefault() ?? string.Empty;
        var userIdStr = req.Headers["X-User-Id"].FirstOrDefault() ?? string.Empty;

        if (!int.TryParse(userIdStr, out var principalId) || principalId <= 0)
        {
            if (string.IsNullOrWhiteSpace(email))
                return ApiResults.BadRequest("X-User-Email header is required.");

            var detail = await _userDetailService.GetByEmailAsync(email);
            principalId = detail.FirstOrDefault()?.UserId ?? 0;
            if (principalId <= 0)
                return ApiResults.BadRequest($"User '{email}' was not found.");
        }

        FinanceDecisionPayload? payload;
        try
        {
            payload = await req.ReadFromJsonAsync<FinanceDecisionPayload>();
        }
        catch
        {
            return ApiResults.BadRequest("Request body is not valid JSON.");
        }

        if (payload is null)
            return ApiResults.BadRequest("Request body is required.");

        try
        {
            var result = await _service.RecordDecisionAsync(id, principalId, payload, req.HttpContext.RequestAborted);

            try
            {
                await _notificationService.NotifyRequesterOnDecisionAsync(
                    result.RequesterPrincipalId,
                    id,
                    result.RequestDisplayId,
                    payload.DecisionCode!,
                    req.HttpContext.RequestAborted);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "In-app notification failed for decision on request {Id}.", id);
            }

            try
            {
                await _emailNotificationService.SendDecisionNotificationAsync(
                    new RequisitionDecisionEvent
                    {
                        RequestId        = id,
                        RequestNumber    = result.RequestDisplayId,
                        RequesterEmail   = result.RequesterEmail,
                        RequesterName    = result.RequesterName,
                        DecisionCode     = payload.DecisionCode!,
                        DecisionReason   = payload.DecisionReason,
                        ApprovedFromDate = payload.ApprovedFromDate,
                        ApprovedToDate   = payload.ApprovedToDate,
                        HRUCCode    = result.HRUCCode,
                        HRUCCodes   = result.HRUCCodes,
                        Attachments = payload.DecisionCode!.Equals("OUT_OF_BUDGET", StringComparison.OrdinalIgnoreCase)
                            ? [new NotificationAttachment { FileName = "Business Justification and Resource Approval Form_agency request.xlsx", Url = string.Format("https://{0}.blob.core.windows.net/emailattachments/BusinessJustificationAndResourceApprovalForm_AgencyRequest.xlsx", _configuration["EmailAttachmentStorageAccount"]) }]
                            : [],
                    },
                    req.HttpContext.RequestAborted);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Email notification failed for decision on request {Id}.", id);
            }

            return ApiResults.Created(new { approvalId = result.StaffingRequestStatusHistoryId });
        }
        catch (ArgumentException ex)
        {
            return ApiResults.BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to record Finance decision for request {Id}.", id);
            return ApiResults.InternalError("Unable to record Finance decision.");
        }
    }
}
