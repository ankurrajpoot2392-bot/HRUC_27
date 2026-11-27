using HRUC.Staffing.Data.Repositories;
using HRUC.Staffing.Models;
using Microsoft.Extensions.Logging;

namespace HRUC.Staffing.Services;

public sealed class InAppNotificationService : IInAppNotificationService
{
    private readonly IInAppNotificationRepository _repository;
    private readonly ILogger<InAppNotificationService> _logger;

    public InAppNotificationService(IInAppNotificationRepository repository, ILogger<InAppNotificationService> logger)
    {
        _repository = repository;
        _logger     = logger;
    }

    public async Task FanOutToApproversAsync(IEnumerable<UserDetail> approvers, long staffingRequestId, string requestDisplayId, CancellationToken ct = default)
    {
        const string notificationType = "REQUEST_SUBMITTED";
        const string title            = "New staffing request submitted";
        var          message          = $"Request {requestDisplayId} has been submitted and requires your review.";
        var          actionUrl        = $"/temporary-staffing/requests/{staffingRequestId}";

        // Create the single shared Notification record first.
        // StaffingRequestApprovalId is NULL here — it has a FK to [staffing].[StaffingRequestApproval]
        // and no approval record exists at submission time.
        long notificationId;
        try
        {
            notificationId = await _repository.CreateNotificationAsync(
                staffingRequestId,
                staffingRequestApprovalId: null,
                notificationType,
                title,
                message,
                actionUrl,
                expiresUtc: null,
                ct);

            _logger.LogDebug("Notification record created (NotificationId={NotificationId}) for request {RequestId}.", notificationId, staffingRequestId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to create Notification record for request {RequestId}.", staffingRequestId);
            return;
        }

        // Fan out one UserNotification row per approver.
        foreach (var approver in approvers)
        {
            try
            {
                await _repository.InsertUserNotificationAsync(notificationId, approver.UserId, ct);
                _logger.LogDebug("UserNotification inserted for approver {UserId}.", approver.UserId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to insert UserNotification for approver {UserId}.", approver.UserId);
            }
        }
    }

    public async Task NotifyRequesterOnDecisionAsync(
        int requesterPrincipalId,
        long staffingRequestId,
        string requestDisplayId,
        string decisionCode,
        CancellationToken ct = default)
    {
        var (notificationType, title, message) = decisionCode.ToUpperInvariant() switch
        {
            "APPROVE"       => ("REQUEST_APPROVED",        "Staffing request approved",
                                $"Your request {requestDisplayId} has been approved by Finance."),
            "RETURN"        => ("REQUEST_RETURNED",        "Staffing request returned for amendment",
                                $"Your request {requestDisplayId} has been returned. Please review the feedback and resubmit."),
            "REJECT"        => ("REQUEST_REJECTED",        "Staffing request rejected",
                                $"Your request {requestDisplayId} has been rejected by Finance."),
            "OUT_OF_BUDGET" => ("REQUEST_OUT_OF_BUDGET",   "Staffing request awaiting business justification",
                                $"Your request {requestDisplayId} requires a business justification before it can proceed."),
            _               => (string.Empty, string.Empty, string.Empty),
        };

        if (string.IsNullOrEmpty(notificationType))
        {
            _logger.LogWarning("NotifyRequesterOnDecisionAsync: unrecognised decisionCode '{Code}'.", decisionCode);
            return;
        }

        var actionUrl = $"/temporary-staffing/requests/{staffingRequestId}";

        long notificationId;
        try
        {
            notificationId = await _repository.CreateNotificationAsync(
                staffingRequestId,
                staffingRequestApprovalId: null,
                notificationType,
                title,
                message,
                actionUrl,
                expiresUtc: null,
                ct);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to create decision Notification record for request {RequestId}.", staffingRequestId);
            return;
        }

        try
        {
            await _repository.InsertUserNotificationAsync(notificationId, requesterPrincipalId, ct);
            _logger.LogDebug("Decision notification ({Type}) sent to requester {UserId} for request {RequestId}.",
                notificationType, requesterPrincipalId, staffingRequestId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to insert UserNotification for requester {UserId}.", requesterPrincipalId);
        }
    }

    public Task<IEnumerable<NotificationRow>> GetNotificationsAsync(int securityPrincipalId, bool unreadOnly, CancellationToken ct = default) =>
        _repository.GetByPrincipalAsync(securityPrincipalId, unreadOnly, ct);

    public Task<int> GetUnreadCountAsync(int securityPrincipalId, CancellationToken ct = default) =>
        _repository.GetUnreadCountAsync(securityPrincipalId, ct);

    public Task<bool> MarkAsReadAsync(long userNotificationId, int securityPrincipalId, CancellationToken ct = default) =>
        _repository.MarkAsReadAsync(userNotificationId, securityPrincipalId, ct);

    public Task<int> MarkAllAsReadAsync(int securityPrincipalId, CancellationToken ct = default) =>
        _repository.MarkAllAsReadAsync(securityPrincipalId, ct);
}
