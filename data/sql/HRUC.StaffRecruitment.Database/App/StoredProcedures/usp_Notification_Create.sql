-- ============================================================
-- 1. Create the shared Notification record (called once per request)
-- ============================================================
CREATE   PROCEDURE [app].[usp_Notification_Create]
    @StaffingRequestId         BIGINT,
    @StaffingRequestApprovalId BIGINT        = NULL,
    @NotificationType          NVARCHAR(50),
    @Title                     NVARCHAR(200),
    @Message                   NVARCHAR(1000),
    @ActionUrl                 NVARCHAR(500) = NULL,
    @ExpiresUtc                DATETIME2     = NULL
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO [app].[Notification]
        ([StaffingRequestId], [StaffingRequestApprovalId], [NotificationType],
         [Title], [Message], [ActionUrl], [CreatedUtc], [ExpiresUtc])
    OUTPUT INSERTED.[NotificationId]
    VALUES
        (@StaffingRequestId, @StaffingRequestApprovalId, @NotificationType,
         @Title, @Message, @ActionUrl, SYSUTCDATETIME(), @ExpiresUtc);
END
GO
