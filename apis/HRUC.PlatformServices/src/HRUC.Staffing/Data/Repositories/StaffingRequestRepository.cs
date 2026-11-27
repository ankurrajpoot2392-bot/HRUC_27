using Dapper;
using HRUC.Staffing.Models;
using Microsoft.Extensions.Logging;
using System.Data;

namespace HRUC.Staffing.Data.Repositories;

/// <summary>
/// Data access for staffing requests using Dapper + Microsoft.Data.SqlClient.
///
/// All SQL uses parameterized queries — user input is NEVER concatenated into SQL.
/// All connections are opened/closed per operation via `await using` — no persistent connections.
///
/// TODO: Replace table name (dbo.StaffingRequests) and column names with your actual schema.
/// TODO: Replace dbo.fn_GenerateRequestNumber() with your request number generation approach.
/// TODO: If stored procedures exist, use CommandType.StoredProcedure examples below.
/// </summary>
public sealed class StaffingRequestRepository : IStaffingRequestRepository
{
    private readonly IDbConnectionFactory _connectionFactory;
    private readonly ILogger<StaffingRequestRepository> _logger;

    public StaffingRequestRepository(
        IDbConnectionFactory connectionFactory,
        ILogger<StaffingRequestRepository> logger)
    {
        _connectionFactory = connectionFactory;
        _logger = logger;
    }

    public async Task<IEnumerable<StaffingRequest>> GetAllAsync(string? requesterIdFilter = null)
    {
        _logger.LogDebug("Fetching staffing requests. Filter={Filter}.", requesterIdFilter ?? "all");
        await using var connection = _connectionFactory.CreateConnection();

        const string selectColumns = @"
                Id,
                RequestNumber,
                CAST(RequesterId AS NVARCHAR(128))   AS RequesterId,
                RequesterName,
                Department,
                CostCentre,
                RequirementType,
                RequestType,
                EstablishmentNumber,
                EstimatedCost,
                BusinessJustification,
                CAST(IsUrgent AS BIT)                AS IsUrgent,
                BudgetStatus,
                ExistingAgencyMember,
                HourlyRate,
                OtherReason,
                CAST(PreambleConfirmed AS BIT)       AS PreambleConfirmed,
                [Status],
                SubmittedAt";

        if (requesterIdFilter is null)
        {
            var sql = $"SELECT {selectColumns} FROM dbo.StaffingRequests ORDER BY SubmittedAt DESC";
            return await connection.QueryAsync<StaffingRequest>(sql);
        }
        else
        {
            var sql = $"SELECT {selectColumns} FROM dbo.StaffingRequests WHERE CAST(RequesterId AS NVARCHAR(128)) = @RequesterId ORDER BY SubmittedAt DESC";
            return await connection.QueryAsync<StaffingRequest>(sql, new { RequesterId = requesterIdFilter });
        }
    }

    public async Task<StaffingRequest?> GetByIdAsync(int id)
    {
        _logger.LogDebug("Fetching staffing request {Id}.", id);
        await using var connection = _connectionFactory.CreateConnection();

        // TODO: Replace with your actual table name and column names.
        // Stored procedure alternative:
        //   var p = new DynamicParameters();
        //   p.Add("@Id", id);
        //   return await connection.QueryFirstOrDefaultAsync<StaffingRequest>(
        //       "dbo.usp_GetStaffingRequestById", p, commandType: CommandType.StoredProcedure);
        const string sql = @"
            SELECT
                Id,
                RequestNumber,
                CAST(RequesterId AS NVARCHAR(128))   AS RequesterId,
                RequesterName,
                Department,
                CostCentre,
                RequirementType,
                RequestType,
                EstablishmentNumber,
                EstimatedCost,
                BusinessJustification,
                CAST(IsUrgent AS BIT)                AS IsUrgent,
                BudgetStatus,
                ExistingAgencyMember,
                HourlyRate,
                OtherReason,
                CAST(PreambleConfirmed AS BIT)       AS PreambleConfirmed,
                [Status],
                SubmittedAt
            FROM dbo.StaffingRequests
            WHERE Id = @Id";

        return await connection.QueryFirstOrDefaultAsync<StaffingRequest>(sql, new { Id = id });
    }

    public async Task<StaffingRequest> CreateAsync(
        string requesterId,
        string requesterName,
        CreateStaffingRequestPayload payload)
    {
        _logger.LogDebug("Creating staffing request for requester {RequesterId}.", requesterId);
        await using var connection = _connectionFactory.CreateConnection();

        // TODO: Replace with your actual table name, column names, and request number logic.
        // If using a stored procedure:
        //   var p = new DynamicParameters();
        //   p.Add("@RequesterId", requesterId);
        //   p.Add("@RequesterName", requesterName);
        //   p.Add("@Department", payload.Department);
        //   // ... add remaining parameters
        //   return await connection.QuerySingleAsync<StaffingRequest>(
        //       "dbo.usp_CreateStaffingRequest", p, commandType: CommandType.StoredProcedure);
        const string sql = @"
            INSERT INTO dbo.StaffingRequests (
                RequestNumber,
                RequesterId,
                RequesterName,
                Department,
                CostCentre,
                RequirementType,
                RequestType,
                EstablishmentNumber,
                EstimatedCost,
                BusinessJustification,
                IsUrgent,
                BudgetStatus,
                ExistingAgencyMember,
                HourlyRate,
                OtherReason,
                PreambleConfirmed,
                [Status],
                SubmittedAt
            )
            OUTPUT
                INSERTED.Id,
                INSERTED.RequestNumber,
                CAST(INSERTED.RequesterId AS NVARCHAR(128)) AS RequesterId,
                INSERTED.RequesterName,
                INSERTED.Department,
                INSERTED.CostCentre,
                INSERTED.RequirementType,
                INSERTED.RequestType,
                INSERTED.EstablishmentNumber,
                INSERTED.EstimatedCost,
                INSERTED.BusinessJustification,
                CAST(INSERTED.IsUrgent AS BIT) AS IsUrgent,
                INSERTED.BudgetStatus,
                INSERTED.ExistingAgencyMember,
                INSERTED.HourlyRate,
                INSERTED.OtherReason,
                CAST(INSERTED.PreambleConfirmed AS BIT) AS PreambleConfirmed,
                INSERTED.[Status],
                INSERTED.SubmittedAt
            VALUES (
                -- TODO: Replace with your request number generation.
                -- Options: identity column, sequence, application-generated, stored procedure.
                CONCAT('TSR-', FORMAT(NEXT VALUE FOR dbo.seq_RequestNumber, '0000')),
                @RequesterId,
                @RequesterName,
                @Department,
                @CostCentre,
                @RequirementType,
                @RequestType,
                @EstablishmentNumber,
                @EstimatedCost,
                @BusinessJustification,
                @IsUrgent,
                @BudgetStatus,
                @ExistingAgencyMember,
                @HourlyRate,
                @OtherReason,
                @PreambleConfirmed,
                'Submitted',
                GETUTCDATE()
            )";

        return await connection.QuerySingleAsync<StaffingRequest>(sql, new
        {
            RequesterId = requesterId,
            RequesterName = requesterName,
            payload.Department,
            payload.CostCentre,
            payload.RequirementType,
            payload.RequestType,
            payload.EstablishmentNumber,
            payload.EstimatedCost,
            payload.BusinessJustification,
            payload.IsUrgent,
            payload.BudgetStatus,
            payload.ExistingAgencyMember,
            payload.HourlyRate,
            payload.OtherReason,
            payload.PreambleConfirmed,
        });
    }
}
