
using Dapper;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Security;

/// <summary>
/// Database-backed permission validation.
///
/// Validates whether an Entra authenticated user
/// has a permission through their assigned roles.
///
/// Security model:
/// SecurityPrincipal -> PrincipalRole -> Role
/// -> RolePermission -> Permission
///
/// Default: Deny when no matching permission exists.
/// </summary>
public sealed class SqlRbacPermissionService
    : IRbacPermissionService
{
    private readonly string _connectionString;
    private readonly ILogger<SqlRbacPermissionService> _logger;

    public SqlRbacPermissionService(
        IConfiguration configuration,
        ILogger<SqlRbacPermissionService> logger)
    {
        _connectionString =
            configuration["SecurityDbConnectionString"]
            ?? throw new InvalidOperationException(
                "SecurityDbConnectionString is not configured.");

        _logger = logger;
    }

    public async Task<bool> HasPermissionAsync(
        string tenantId,
        string userObjectId,
        string permission,
        CancellationToken cancellationToken = default)
    {
        if (!Guid.TryParse(tenantId, out var tenantGuid) ||
            !Guid.TryParse(userObjectId, out var userGuid) ||
            string.IsNullOrWhiteSpace(permission))
        {
            return false;
        }

        // Assumed schema: adjust identifiers to match
        // your existing database definitions.
        const string sql = """
            SELECT CASE WHEN EXISTS
            (
                SELECT 1
                FROM dbo.SecurityPrincipal sp

                INNER JOIN dbo.PrincipalRole pr
                    ON pr.PrincipalId = sp.PrincipalId

                INNER JOIN dbo.[Role] r
                    ON r.RoleId = pr.RoleId

                INNER JOIN dbo.RolePermission rp
                    ON rp.RoleId = r.RoleId

                INNER JOIN dbo.Permission p
                    ON p.PermissionId = rp.PermissionId

                WHERE sp.EntraObjectId = @UserObjectId
                  AND sp.TenantId = @TenantId
                  AND p.PermissionName = @Permission
            )
            THEN 1 ELSE 0 END;
            """;

        try
        {
            await using var connection =
                new SqlConnection(_connectionString);

            await connection.OpenAsync(cancellationToken);

            var command = new CommandDefinition(
                commandText: sql,
                parameters: new
                {
                    UserObjectId = userGuid,
                    TenantId = tenantGuid,
                    Permission = permission
                },
                commandTimeout: 30,
                cancellationToken: cancellationToken);

            var result =
                await connection.QuerySingleAsync<int>(command);

            var authorised = result == 1;

            if (!authorised)
            {
                _logger.LogWarning(
                    "RBAC access denied. Permission: {Permission}",
                    permission);
            }

            return authorised;
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "RBAC permission validation failed for {Permission}",
                permission);

            // Fail closed: never authorise when the
            // database cannot validate permissions.
            throw;
        }
    }
}
