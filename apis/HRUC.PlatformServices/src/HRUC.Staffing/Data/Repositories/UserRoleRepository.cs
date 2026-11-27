using System.Data;
using System.Text.Json;
using Dapper;
using HRUC.Staffing.Models;
using HRUC.Staffing.Services;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Logging;

namespace HRUC.Staffing.Data.Repositories;

/// <summary>
/// Calls the [security] stored procedures that read and change who has which application role.
/// The procedures raise error numbers 50101 to 50103 for rule violations; those become
/// <see cref="UserRoleManagementException"/>. Any other database error propagates unchanged.
/// </summary>
public sealed class UserRoleRepository : IUserRoleRepository
{
    private const int PrincipalNotFound = 50101;
    private const int NoRolesSelected = 50102;
    private const int InvalidRoles = 50103;

    private readonly IDbConnectionFactory _connectionFactory;
    private readonly ILogger<UserRoleRepository> _logger;

    public UserRoleRepository(IDbConnectionFactory connectionFactory, ILogger<UserRoleRepository> logger)
    {
        _connectionFactory = connectionFactory;
        _logger = logger;
    }

    public async Task<bool> IsAdministratorAsync(string email, CancellationToken cancellationToken = default)
    {
        await using var connection = _connectionFactory.CreateConnection();

        return await connection.QuerySingleAsync<bool>(new CommandDefinition(
            "[security].[usp_Admin_IsAdministrator]",
            new { PrincipalName = email },
            commandType: CommandType.StoredProcedure,
            cancellationToken: cancellationToken));
    }

    public async Task<IReadOnlyList<UserRoleRow>> ListAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = _connectionFactory.CreateConnection();

        var rows = await connection.QueryAsync<UserRoleRow>(new CommandDefinition(
            "[security].[usp_UserRole_List]",
            commandType: CommandType.StoredProcedure,
            cancellationToken: cancellationToken));

        return rows.AsList();
    }

    public async Task<UserRoleOptions> GetOptionsAsync(CancellationToken cancellationToken = default)
    {
        await using var connection = _connectionFactory.CreateConnection();

        using var grid = await connection.QueryMultipleAsync(new CommandDefinition(
            "[security].[usp_UserRole_GetOptions]",
            commandType: CommandType.StoredProcedure,
            cancellationToken: cancellationToken));

        var roles = (await grid.ReadAsync<RoleOption>()).AsList();
        var principals = (await grid.ReadAsync<PrincipalOption>()).AsList();

        return new UserRoleOptions { Roles = roles, Principals = principals };
    }

    public async Task SetRolesAsync(int principalId, IReadOnlyCollection<int> roleIds, CancellationToken cancellationToken = default)
    {
        await using var connection = _connectionFactory.CreateConnection();

        try
        {
            await connection.ExecuteAsync(new CommandDefinition(
                "[security].[usp_UserRole_Set]",
                new
                {
                    SecurityPrincipalId = principalId,
                    RoleIdsJson = JsonSerializer.Serialize(roleIds.Distinct()),
                },
                commandType: CommandType.StoredProcedure,
                cancellationToken: cancellationToken));
        }
        catch (SqlException ex) when (ex.Number is PrincipalNotFound or NoRolesSelected or InvalidRoles)
        {
            _logger.LogWarning("Set roles for principal {PrincipalId} rejected by the database: {Message}", principalId, ex.Message);
            throw Translate(ex);
        }
    }

    public async Task<int> RemoveAllRolesAsync(int principalId, CancellationToken cancellationToken = default)
    {
        await using var connection = _connectionFactory.CreateConnection();

        try
        {
            return await connection.QuerySingleAsync<int>(new CommandDefinition(
                "[security].[usp_UserRole_RemoveAll]",
                new { SecurityPrincipalId = principalId },
                commandType: CommandType.StoredProcedure,
                cancellationToken: cancellationToken));
        }
        catch (SqlException ex) when (ex.Number == PrincipalNotFound)
        {
            _logger.LogWarning("Remove roles for principal {PrincipalId} rejected: principal not found.", principalId);
            throw Translate(ex);
        }
    }

    private static UserRoleManagementException Translate(SqlException ex) =>
        new(ex.Number == PrincipalNotFound ? UserRoleFailure.NotFound : UserRoleFailure.Validation, ex.Message);
}
