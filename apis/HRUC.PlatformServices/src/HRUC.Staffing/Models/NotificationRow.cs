namespace HRUC.Staffing.Models;

/// <summary>
/// Maps the JOIN result of [app].[UserNotification] + [app].[Notification]
/// returned by [app].[usp_UserNotification_GetByPrincipal].
/// </summary>
public sealed class NotificationRow
{
    public long      UserNotificationId         { get; init; }
    public long      NotificationId             { get; init; }
    public int       SecurityPrincipalId        { get; init; }
    public bool      IsRead                     { get; init; }
    public DateTime? ReadUtc                    { get; init; }
    public bool      IsDismissed                { get; init; }
    public DateTime? DismissedUtc               { get; init; }
    public long      StaffingRequestId          { get; init; }
    public long?     StaffingRequestApprovalId  { get; init; }
    public string    NotificationType           { get; init; } = string.Empty;
    public string    Title                      { get; init; } = string.Empty;
    public string    Message                    { get; init; } = string.Empty;
    public string?   ActionUrl                  { get; init; }
    public DateTime? ExpiresUtc                 { get; init; }
    public DateTime  CreatedUtc                 { get; init; }
}
