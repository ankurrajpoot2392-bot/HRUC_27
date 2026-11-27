CREATE PROCEDURE [security].[usp_UserRole_RemoveAll]
(
    @SecurityPrincipalId INT
)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF NOT EXISTS (SELECT 1 FROM [security].[SecurityPrincipal] WHERE [SecurityPrincipalId] = @SecurityPrincipalId)
        THROW 50101, N'The selected user or group was not found.', 1;

    DECLARE @Removed INT;

    BEGIN TRANSACTION;

        DELETE FROM [security].[PrincipalRole]
        WHERE [SecurityPrincipalId] = @SecurityPrincipalId;

        SET @Removed = @@ROWCOUNT;

        UPDATE [security].[SecurityPrincipal]
        SET [ModifiedUtc] = SYSUTCDATETIME()
        WHERE [SecurityPrincipalId] = @SecurityPrincipalId;

    COMMIT TRANSACTION;

    SELECT @Removed AS RemovedCount;
END;
GO
