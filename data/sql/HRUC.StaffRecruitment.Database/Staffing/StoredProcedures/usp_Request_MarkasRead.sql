

CREATE PROCEDURE [staffing].[usp_Request_MarkAsRead]
(
    @RequestId BIGINT,
    @SecurityPrincipalId INT = NULL
)
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE [staffing].[StaffingRequest]
    SET IsRead = 1
    WHERE StaffingRequestId = @RequestId;

    UPDATE UN
    SET
        UN.IsRead = 1,
        UN.ReadUtc = SYSUTCDATETIME()
    FROM [app].[UserNotification] AS UN
    INNER JOIN [app].[Notification] AS N
        ON N.NotificationId = UN.NotificationId
    WHERE N.StaffingRequestId = @RequestId
      AND UN.SecurityPrincipalId = @SecurityPrincipalId
      AND UN.IsRead = 0;
END;
GO
