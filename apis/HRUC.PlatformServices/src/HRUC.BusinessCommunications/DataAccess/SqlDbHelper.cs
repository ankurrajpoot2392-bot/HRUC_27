
using System.Data;
using Dapper;
using HRUC.BusinessCommunications.Configuration;
using HRUC.BusinessCommunications.Interfaces;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Options;

namespace HRUC.BusinessCommunications.DataAccess;

public sealed class SqlDbHelper : ISqlDbHelper
{
    private readonly string _connectionString;
    private readonly int _commandTimeoutSeconds;

    public SqlDbHelper(IOptions<SqlDatabaseOptions> options)
    {
        var settings = options.Value;
        _connectionString = settings.ConnectionString;
        _commandTimeoutSeconds = settings.CommandTimeoutSeconds;
    }

    private async Task<SqlConnection> OpenConnectionAsync(
        CancellationToken cancellationToken)
    {
        var connection = new SqlConnection(_connectionString);

        try
        {
            await connection.OpenAsync(cancellationToken);
            return connection;
        }
        catch
        {
            await connection.DisposeAsync();
            throw;
        }
    }

    private CommandDefinition CreateCommand(
        string sql,
        object? parameters,
        CommandType commandType,
        CancellationToken cancellationToken)
    {
        return new CommandDefinition(
            commandText: sql,
            parameters: parameters,
            commandTimeout: _commandTimeoutSeconds,
            commandType: commandType,
            cancellationToken: cancellationToken);
    }

    // Multiple records
    public async Task<IReadOnlyList<T>> QueryAsync<T>(
        string sql,
        object? parameters = null,
        CommandType commandType = CommandType.Text,
        CancellationToken cancellationToken = default)
    {
        await using var connection =
            await OpenConnectionAsync(cancellationToken);

        var command = CreateCommand(
            sql, parameters, commandType, cancellationToken);

        var result = await connection.QueryAsync<T>(command);

        return result.ToList();
    }

    // Exactly zero or one record
    // Throws if more than one record is returned
    public async Task<T?> QuerySingleOrDefaultAsync<T>(
        string sql,
        object? parameters = null,
        CommandType commandType = CommandType.Text,
        CancellationToken cancellationToken = default)
    {
        await using var connection =
            await OpenConnectionAsync(cancellationToken);

        var command = CreateCommand(
            sql, parameters, commandType, cancellationToken);

        return await connection.QuerySingleOrDefaultAsync<T>(command);
    }

    // First record, or default if no records
    public async Task<T?> QueryFirstOrDefaultAsync<T>(
        string sql,
        object? parameters = null,
        CommandType commandType = CommandType.Text,
        CancellationToken cancellationToken = default)
    {
        await using var connection =
            await OpenConnectionAsync(cancellationToken);

        var command = CreateCommand(
            sql, parameters, commandType, cancellationToken);

        return await connection.QueryFirstOrDefaultAsync<T>(command);
    }

    // INSERT, UPDATE, DELETE or stored procedures
    public async Task<int> ExecuteAsync(
        string sql,
        object? parameters = null,
        CommandType commandType = CommandType.Text,
        CancellationToken cancellationToken = default)
    {
        await using var connection =
            await OpenConnectionAsync(cancellationToken);

        var command = CreateCommand(
            sql, parameters, commandType, cancellationToken);

        return await connection.ExecuteAsync(command);
    }

    // COUNT, SUM, MAX or a single returned value
    public async Task<T?> ExecuteScalarAsync<T>(
        string sql,
        object? parameters = null,
        CommandType commandType = CommandType.Text,
        CancellationToken cancellationToken = default)
    {
        await using var connection =
            await OpenConnectionAsync(cancellationToken);

        var command = CreateCommand(
            sql, parameters, commandType, cancellationToken);

        return await connection.ExecuteScalarAsync<T>(command);
    }
}
