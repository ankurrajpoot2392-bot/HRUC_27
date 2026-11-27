CREATE PROCEDURE [security].[usp_UserRole_GetOptions]
AS
BEGIN
    SET NOCOUNT ON;

    -- Result set 1: roles an administrator can pick from.
    SELECT
        r.[RoleId],
        r.[RoleCode],
        r.[RoleName],
        r.[Description]
    FROM [security].[Role] r
    WHERE r.[IsActive] = 1
    ORDER BY r.[RoleName];

    -- Result set 2: active users and groups that have no role yet (candidates for "Assign Roles").
    SELECT
        sp.[SecurityPrincipalId] AS PrincipalId,
        sp.[PrincipalType],
        sp.[PrincipalName]       AS Email,
        sp.[DisplayName]
    FROM [security].[SecurityPrincipal] sp
    WHERE sp.[PrincipalType] IN ('User', 'Group')
      AND sp.[IsActive] = 1
      AND NOT EXISTS
      (
          SELECT 1
          FROM [security].[PrincipalRole] pr
          WHERE pr.[SecurityPrincipalId] = sp.[SecurityPrincipalId]
      )
    ORDER BY sp.[DisplayName];
END;
GO
