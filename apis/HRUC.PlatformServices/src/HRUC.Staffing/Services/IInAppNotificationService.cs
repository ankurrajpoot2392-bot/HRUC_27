using HRUC.Staffing.Models;

namespace HRUC.Staffing.Services;

public interface IInAppNotificationService
{
    /// <summary>
    /// Creates one shared [app].[Notification] record then fans out one
    /// [app].[UserNotification] row per approver. Errors per approver are
    /// logged and swallowed so a single failure never blocks request creation.
    /// </summary>
    Task FanOutToApproversAsync(IEnumerable<UserDetail> approvers, long staffingRequestId, string requestDisplayId, CancellationToken ct = default);

    /// <summary>
    /// Sends an in-app notification to the requester when a Finance decision is recorded
    /// (Approve / Return / Reject / Out of Budget). Errors are logged and swallowed.
    /// </summary>
    Task NotifyRequesterOnDecisionAsync(int requesterPrincipalId, long staffingRequestId, string requestDisplayId, string decisionCode, CancellationToken ct = default);

    Task<IEnumerable<NotificationRow>> GetNotificationsAsync(int securityPrincipalId, bool unreadOnly, CancellationToken ct = default);
    Task<int>  GetUnreadCountAsync(int securityPrincipalId, CancellationToken ct = default);

    /// <param name="userNotificationId">The per-recipient UserNotificationId (not the shared NotificationId).</param>
    Task<bool> MarkAsReadAsync(long userNotificationId, int securityPrincipalId, CancellationToken ct = default);
    Task<int>  MarkAllAsReadAsync(int securityPrincipalId, CancellationToken ct = default);
}
