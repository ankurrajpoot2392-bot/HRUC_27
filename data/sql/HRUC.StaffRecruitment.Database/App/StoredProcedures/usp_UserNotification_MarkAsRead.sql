-- ============================================================
-- 5. Mark a single notification as read
--    Uses UserNotificationId (not NotificationId) so the scope
--    is per-user — one approver marking read does not affect others
-- ============================================================
CREATE   PROCEDURE [app].[usp_UserNotification_MarkAsRead]
    @UserNotificationId  BIGINT,
    @SecurityPrincipalId INT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE [app].[UserNotification]
    SET    [IsRead]  = 1,
           [ReadUtc] = SYSUTCDATETIME()
    WHERE  [UserNotificationId]  = @UserNotificationId
      AND  [SecurityPrincipalId] = @SecurityPrincipalId
      AND  [IsRead] = 0;

    SELECT @@ROWCOUNT AS UpdatedCount;
END
GO
