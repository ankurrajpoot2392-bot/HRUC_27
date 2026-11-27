using Dapper;
using HRUC.Staffing.Models;
using Microsoft.Extensions.Logging;
using System.Data;

namespace HRUC.Staffing.Data.Repositories;

/// <summary>
/// Calls [staffing].[usp_GetUserDetailByPrinciple] to load the user's DB identity and roles.
/// Returns one row per assigned role — callers must handle the multi-row result.
/// </summary>
public sealed class UserDetailRepository : IUserDetailRepository
{
    private readonly IDbConnectionFactory _connectionFactory;
    private readonly ILogger<UserDetailRepository> _logger;

    public UserDetailRepository(IDbConnectionFactory connectionFactory, ILogger<UserDetailRepository> logger)
    {
        _connectionFactory = connectionFactory;
        _logger = logger;
    }

    public async Task<IEnumerable<UserDetail>> GetByEmailAsync(string email)
    {
        _logger.LogDebug("Fetching user detail for {Email}.", email);
        await using var connection = _connectionFactory.CreateConnection();

        return await connection.QueryAsync<UserDetail>(
            "[staffing].[usp_GetUserDetailByPrinciple]",
            new { PrincipalName = email },
            commandType: CommandType.StoredProcedure);
    }

    public async Task<int?> GetActiveUserIdAsync(Guid objectId, string? email, CancellationToken ct = default)
    {
        await using var connection = _connectionFactory.CreateConnection();
        return await connection.QuerySingleOrDefaultAsync<int?>(new CommandDefinition(
            """
            SELECT TOP (1) SecurityPrincipalId
            FROM [security].[SecurityPrincipal]
            WHERE IsActive = 1 AND PrincipalType = 'User'
              AND (ExternalObjectId = @ObjectId OR (ExternalObjectId IS NULL AND PrincipalName = @Email))
            ORDER BY CASE WHEN ExternalObjectId = @ObjectId THEN 0 ELSE 1 END;
            """,
            new { ObjectId = objectId, Email = email },
            cancellationToken: ct));
    }

    public async Task<List<UserDetail>> GetApproverEmailAsync()
    {
        _logger.LogDebug("Fetching approver user details.");

        await using var connection = _connectionFactory.CreateConnection();

        var result = await connection.QueryAsync<UserDetail>(
            "[staffing].[usp_GetApproverList]",
            commandType: CommandType.StoredProcedure);

        return result.AsList();
    }
}
