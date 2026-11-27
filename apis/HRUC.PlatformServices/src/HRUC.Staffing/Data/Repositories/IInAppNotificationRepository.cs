using HRUC.Staffing.Models;

namespace HRUC.Staffing.Data.Repositories;

public interface IInAppNotificationRepository
{
    /// <summary>Creates the shared [app].[Notification] record. Returns the new NotificationId.</summary>
    Task<long> CreateNotificationAsync(
        long      staffingRequestId,
        long?     staffingRequestApprovalId,
        string    notificationType,
        string    title,
        string    message,
        string?   actionUrl,
        DateTime? expiresUtc,
        CancellationToken ct = default);

    /// <summary>Creates one [app].[UserNotification] row for a single recipient. Returns UserNotificationId.</summary>
    Task<long> InsertUserNotificationAsync(long notificationId, int securityPrincipalId, CancellationToken ct = default);

    Task<IEnumerable<NotificationRow>> GetByPrincipalAsync(int securityPrincipalId, bool unreadOnly, CancellationToken ct = default);
    Task<int>  GetUnreadCountAsync(int securityPrincipalId, CancellationToken ct = default);
    Task<bool> MarkAsReadAsync(long userNotificationId, int securityPrincipalId, CancellationToken ct = default);
    Task<int>  MarkAllAsReadAsync(int securityPrincipalId, CancellationToken ct = default);
}
