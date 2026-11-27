-- ============================================================
-- 3. Get all (or unread-only) notifications for a user
-- ============================================================
CREATE   PROCEDURE [app].[usp_UserNotification_GetByPrincipal]
    @SecurityPrincipalId INT,
    @UnreadOnly          BIT = 0
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        un.[UserNotificationId],
        un.[NotificationId],
        un.[SecurityPrincipalId],
        un.[IsRead],
        un.[ReadUtc],
        un.[IsDismissed],
        un.[DismissedUtc],
        n.[StaffingRequestId],
        n.[StaffingRequestApprovalId],
        n.[NotificationType],
        n.[Title],
        n.[Message],
        n.[ActionUrl],
        n.[ExpiresUtc],
        un.[CreatedUtc]
    FROM [app].[UserNotification] un WITH (NOLOCK)
    INNER JOIN [app].[Notification] n WITH (NOLOCK)
        ON n.[NotificationId] = un.[NotificationId]
    WHERE un.[SecurityPrincipalId] = @SecurityPrincipalId
      AND un.[IsDismissed] = 0
      AND (@UnreadOnly = 0 OR un.[IsRead] = 0)
      AND (n.[ExpiresUtc] IS NULL OR n.[ExpiresUtc] > SYSUTCDATETIME())
    ORDER BY un.[CreatedUtc] DESC;
END
GO
