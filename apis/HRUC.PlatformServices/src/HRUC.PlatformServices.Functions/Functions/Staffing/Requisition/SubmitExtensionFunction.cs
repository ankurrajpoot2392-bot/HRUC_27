using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Models;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.Requisition;

/// <summary>
/// POST /api/requisitions/{id}/submit-extension
///
/// Allows the original requester of an Approved staffing request to submit an
/// extension request, changing the status to Extension Submitted.
///
/// Headers:
///   X-User-Id    — SecurityPrincipalId of the Requester (required)
///   X-User-Email — used as fallback to resolve the principal when X-User-Id is absent
///
/// Response:
///   200: { "success": true,  "data": { "historyId": 123 } }
///   400: { "success": false, "message": "..." }
///   500: { "success": false, "message": "Unable to submit extension request." }
/// </summary>
public sealed class SubmitExtensionFunction
{
    private readonly IRequisitionService          _service;
    private readonly IUserDetailService           _userDetailService;
    private readonly INotificationService         _notificationService;
    private readonly IInAppNotificationService    _inAppNotificationService;
    private readonly ILogger<SubmitExtensionFunction> _logger;

    public SubmitExtensionFunction(
        IRequisitionService       service,
        IUserDetailService        userDetailService,
        INotificationService      notificationService,
        IInAppNotificationService inAppNotificationService,
        ILogger<SubmitExtensionFunction> logger)
    {
        _service                  = service;
        _userDetailService        = userDetailService;
        _notificationService      = notificationService;
        _inAppNotificationService = inAppNotificationService;
        _logger                   = logger;
    }

    [Function(nameof(SubmitExtension))]
    public async Task<IActionResult> SubmitExtension(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "requisitions/{id:long}/submit-extension")] HttpRequest req,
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

        SubmitExtensionPayload? payload;
        try
        {
            payload = await req.ReadFromJsonAsync<SubmitExtensionPayload>(
                cancellationToken: req.HttpContext.RequestAborted);
        }
        catch
        {
            return ApiResults.BadRequest("Request body is not valid JSON.");
        }

        if (payload is null)
            return ApiResults.BadRequest("Request body is required.");

        try
        {
            _logger.LogInformation(
                "SubmitExtension for request {RequestId} by principal {PrincipalId}.", id, principalId);

            var result = await _service.SubmitExtensionAsync(
                (int)id, principalId, payload, req.HttpContext.RequestAborted);

            // Notify approvers that an extension has been submitted
            List<UserDetail> approvers;
            try
            {
                approvers = (await _userDetailService.GetApproversAsync()).ToList();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to load approvers for extension on request {RequestId}. Notifications skipped.", id);
                approvers = [];
            }

            if (approvers.Count > 0)
            {
                try
                {
                    await _notificationService.SendSubmissionNotificationAsync(
                        new RequisitionSubmittedEvent
                        {
                            RequestNumber  = result.RequestDisplayId,
                            RequestId      = id,
                            RequesterEmail = result.RequesterEmail,
                            RequesterName  = result.RequesterName,
                            DepartmentName = string.Empty,
                            College        = string.Empty,
                        }, approvers, email,
                        req.HttpContext.RequestAborted);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Email notification failed for extension on request {RequestId}.", id);
                }

                try
                {
                    await _inAppNotificationService.FanOutToApproversAsync(
                        approvers, id, result.RequestDisplayId, req.HttpContext.RequestAborted);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "In-app notification fan-out failed for extension on request {RequestId}.", id);
                }
            }

            return ApiResults.Ok(new { historyId = result.StaffingRequestStatusHistoryId });
        }
        catch (ArgumentException ex)
        {
            return ApiResults.BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to submit extension for request {RequestId}.", id);
            return ApiResults.InternalError("Unable to submit extension request.");
        }
    }
}
