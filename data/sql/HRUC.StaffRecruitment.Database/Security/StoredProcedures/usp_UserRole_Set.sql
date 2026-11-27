CREATE PROCEDURE [security].[usp_UserRole_Set]
(
    @SecurityPrincipalId INT,
    @RoleIdsJson         NVARCHAR(MAX) -- JSON array of role ids, for example [1,4]
)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @Roles TABLE ([RoleId] INT NOT NULL PRIMARY KEY);

    INSERT INTO @Roles ([RoleId])
    SELECT DISTINCT TRY_CAST([value] AS INT)
    FROM OPENJSON(@RoleIdsJson)
    WHERE TRY_CAST([value] AS INT) IS NOT NULL;

    IF NOT EXISTS (SELECT 1 FROM [security].[SecurityPrincipal] WHERE [SecurityPrincipalId] = @SecurityPrincipalId)
        THROW 50101, N'The selected user or group was not found.', 1;

    IF NOT EXISTS (SELECT 1 FROM @Roles)
        THROW 50102, N'Select at least one role.', 1;

    IF EXISTS
    (
        SELECT 1
        FROM @Roles x
        LEFT JOIN [security].[Role] r
            ON r.[RoleId] = x.[RoleId]
           AND r.[IsActive] = 1
        WHERE r.[RoleId] IS NULL
    )
        THROW 50103, N'One or more selected roles do not exist or are inactive.', 1;

    BEGIN TRANSACTION;

        -- Remove roles that are no longer selected.
        DELETE pr
        FROM [security].[PrincipalRole] pr
        WHERE pr.[SecurityPrincipalId] = @SecurityPrincipalId
          AND NOT EXISTS (SELECT 1 FROM @Roles x WHERE x.[RoleId] = pr.[RoleId]);

        -- Add roles that are newly selected.
        INSERT INTO [security].[PrincipalRole] ([SecurityPrincipalId], [RoleId])
        SELECT @SecurityPrincipalId, x.[RoleId]
        FROM @Roles x
        WHERE NOT EXISTS
        (
            SELECT 1
            FROM [security].[PrincipalRole] pr
            WHERE pr.[SecurityPrincipalId] = @SecurityPrincipalId
              AND pr.[RoleId] = x.[RoleId]
        );

        UPDATE [security].[SecurityPrincipal]
        SET [ModifiedUtc] = SYSUTCDATETIME()
        WHERE [SecurityPrincipalId] = @SecurityPrincipalId;

    COMMIT TRANSACTION;
END;
GO
