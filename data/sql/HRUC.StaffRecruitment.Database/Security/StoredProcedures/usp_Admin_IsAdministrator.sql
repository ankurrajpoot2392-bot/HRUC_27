CREATE PROCEDURE [security].[usp_Admin_IsAdministrator]
(
    @PrincipalName NVARCHAR(320)
)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT CAST(CASE WHEN EXISTS
    (
        SELECT 1
        FROM [security].[SecurityPrincipal] sp
        INNER JOIN [security].[PrincipalRole] pr
            ON pr.[SecurityPrincipalId] = sp.[SecurityPrincipalId]
        INNER JOIN [security].[Role] r
            ON r.[RoleId] = pr.[RoleId]
           AND r.[IsActive] = 1
        WHERE sp.[PrincipalType] = 'User'
          AND sp.[IsActive] = 1
          AND sp.[PrincipalName] = @PrincipalName
          AND r.[RoleCode] = 'ADMINISTRATOR'
    ) THEN 1 ELSE 0 END AS BIT) AS IsAdministrator;
END;
GO
