-- ============================================================
-- 6. Mark all unread notifications as read for a user
-- ============================================================
CREATE   PROCEDURE [app].[usp_UserNotification_MarkAllAsRead]
    @SecurityPrincipalId INT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE [app].[UserNotification]
    SET    [IsRead]  = 1,
           [ReadUtc] = SYSUTCDATETIME()
    WHERE  [SecurityPrincipalId] = @SecurityPrincipalId
      AND  [IsRead] = 0;

    SELECT @@ROWCOUNT AS UpdatedCount;
END
GO
