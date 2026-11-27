CREATE PROCEDURE [security].[usp_UserRole_List]
AS
BEGIN
    SET NOCOUNT ON;

    -- One row per user (or group) per active role. Only principals that have at least one role appear.
    SELECT
        sp.[SecurityPrincipalId] AS PrincipalId,
        sp.[PrincipalType],
        sp.[PrincipalName]       AS Email,
        sp.[DisplayName],
        sp.[IsActive]            AS PrincipalIsActive,
        r.[RoleId],
        r.[RoleCode],
        r.[RoleName]
    FROM [security].[SecurityPrincipal] sp
    INNER JOIN [security].[PrincipalRole] pr
        ON pr.[SecurityPrincipalId] = sp.[SecurityPrincipalId]
    INNER JOIN [security].[Role] r
        ON r.[RoleId] = pr.[RoleId]
       AND r.[IsActive] = 1
    WHERE sp.[PrincipalType] IN ('User', 'Group')
    ORDER BY
        sp.[DisplayName],
        sp.[SecurityPrincipalId],
        r.[RoleName];
END;
GO
