-- ============================================================
-- 2. Create one UserNotification row per recipient
--    (called once per approver after usp_Notification_Create)
-- ============================================================
CREATE   PROCEDURE [app].[usp_UserNotification_Insert]
    @NotificationId      BIGINT,
    @SecurityPrincipalId INT
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO [app].[UserNotification]
        ([NotificationId], [SecurityPrincipalId], [IsRead], [IsDismissed], [CreatedUtc])
    OUTPUT INSERTED.[UserNotificationId]
    VALUES
        (@NotificationId, @SecurityPrincipalId, 0, 0, SYSUTCDATETIME());
END
GO
