using HRUC.Staffing.Models;

namespace HRUC.Staffing.Data.Repositories;

public interface IFinanceDecisionRepository
{
    Task<FinanceDecisionResult> RecordDecisionAsync(long staffingRequestId, int reviewerPrincipalId, FinanceDecisionPayload payload, CancellationToken ct = default);
    Task<IEnumerable<FinanceDecisionHistoryItem>> GetHistoryAsync(long staffingRequestId, CancellationToken ct = default);
}
