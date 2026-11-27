-- ============================================================
-- 4. Get unread count for a user
-- ============================================================
CREATE   PROCEDURE [app].[usp_UserNotification_GetUnreadCount]
    @SecurityPrincipalId INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT COUNT(1) AS UnreadCount
    FROM [app].[UserNotification] un WITH (NOLOCK)
    INNER JOIN [app].[Notification] n WITH (NOLOCK)
        ON n.[NotificationId] = un.[NotificationId]
    WHERE un.[SecurityPrincipalId] = @SecurityPrincipalId
      AND un.[IsRead]      = 0
      AND un.[IsDismissed] = 0
      AND (n.[ExpiresUtc] IS NULL OR n.[ExpiresUtc] > SYSUTCDATETIME());
END
GO
