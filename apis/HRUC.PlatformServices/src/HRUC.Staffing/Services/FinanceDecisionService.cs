using HRUC.Staffing.Data.Repositories;
using HRUC.Staffing.Models;
using Microsoft.Extensions.Logging;

namespace HRUC.Staffing.Services;

public sealed class FinanceDecisionService : IFinanceDecisionService
{
    private static readonly HashSet<string> ValidCodes =
        new(StringComparer.OrdinalIgnoreCase) { "APPROVE", "RETURN", "REJECT", "OUT_OF_BUDGET", "EXTNS_APPROVE", "EXTNS_REJECT" };

    private readonly IFinanceDecisionRepository _repository;
    private readonly ILogger<FinanceDecisionService> _logger;

    public FinanceDecisionService(IFinanceDecisionRepository repository, ILogger<FinanceDecisionService> logger)
    {
        _repository = repository;
        _logger     = logger;
    }

    public async Task<FinanceDecisionResult> RecordDecisionAsync(
        long staffingRequestId,
        int reviewerPrincipalId,
        FinanceDecisionPayload payload,
        CancellationToken ct = default)
    {
        var code = (payload.DecisionCode ?? string.Empty).Trim().ToUpperInvariant();

        if (!ValidCodes.Contains(code))
            throw new ArgumentException($"Invalid decision code '{payload.DecisionCode}'. Must be APPROVE, RETURN, REJECT, OUT_OF_BUDGET, EXTNS_APPROVE, or EXTNS_REJECT.");

        if (code is "APPROVE" or "EXTNS_APPROVE")
        {
            if (payload.ApprovedFromDate is null)
                throw new ArgumentException("Approved From Date is required when approving a request.");
            if (payload.ApprovedToDate is null)
                throw new ArgumentException("Approved To Date is required when approving a request.");
            if (payload.ApprovedToDate < payload.ApprovedFromDate)
                throw new ArgumentException("Approved To Date must not be earlier than Approved From Date.");
        }

        if (code is "RETURN" or "REJECT" or "EXTNS_REJECT" && string.IsNullOrWhiteSpace(payload.DecisionReason))
            throw new ArgumentException($"A reason is required when the decision is {code}.");

        payload.DecisionCode = code;

        _logger.LogInformation("Finance decision {Code} recorded for request {Id} by principal {Principal}.",
            code, staffingRequestId, reviewerPrincipalId);

        return await _repository.RecordDecisionAsync(staffingRequestId, reviewerPrincipalId, payload, ct);
    }

    public Task<IEnumerable<FinanceDecisionHistoryItem>> GetHistoryAsync(
        long staffingRequestId,
        CancellationToken ct = default)
        => _repository.GetHistoryAsync(staffingRequestId, ct);
}
