using Dapper;
using HRUC.Staffing.Models;
using Microsoft.Extensions.Logging;

namespace HRUC.Staffing.Data.Repositories;

public sealed class FinanceDecisionRepository : IFinanceDecisionRepository
{
    private readonly IDbConnectionFactory _connectionFactory;
    private readonly ILogger<FinanceDecisionRepository> _logger;

    public FinanceDecisionRepository(IDbConnectionFactory connectionFactory, ILogger<FinanceDecisionRepository> logger)
    {
        _connectionFactory = connectionFactory;
        _logger            = logger;
    }

    public async Task<FinanceDecisionResult> RecordDecisionAsync(
        long staffingRequestId,
        int reviewerPrincipalId,
        FinanceDecisionPayload payload,
        CancellationToken ct = default)
    {
        _logger.LogDebug("Recording Finance decision {Code} for request {Id}.", payload.DecisionCode, staffingRequestId);
        await using var connection = _connectionFactory.CreateConnection();

        return await connection.QuerySingleAsync<FinanceDecisionResult>(
            "[staffing].[usp_Finance_RecordDecision]",
            new
            {
                StaffingRequestId   = staffingRequestId,
                ReviewerPrincipalId = reviewerPrincipalId,
                payload.DecisionCode,
                FinanceNote         = payload.FinanceNote,
                DecisionReason      = payload.DecisionReason,
                ApprovedFromDate    = payload.ApprovedFromDate?.ToDateTime(TimeOnly.MinValue),
                ApprovedToDate      = payload.ApprovedToDate?.ToDateTime(TimeOnly.MinValue),
            },
            commandType: System.Data.CommandType.StoredProcedure);
    }

    public async Task<IEnumerable<FinanceDecisionHistoryItem>> GetHistoryAsync(
        long staffingRequestId,
        CancellationToken ct = default)
    {
        _logger.LogDebug("Fetching Finance decision history for request {Id}.", staffingRequestId);
        await using var connection = _connectionFactory.CreateConnection();

        return await connection.QueryAsync<FinanceDecisionHistoryItem>(
            "[staffing].[usp_Finance_GetApprovalHistory]",
            new { StaffingRequestId = staffingRequestId },
            commandType: System.Data.CommandType.StoredProcedure);
    }
}
