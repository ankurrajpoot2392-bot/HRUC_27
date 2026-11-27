using HRUC.Staffing.Models;

namespace HRUC.Staffing.Services;

public interface IFinanceDecisionService
{
    /// <summary>Validates and records a Finance decision. Returns the result including requester info for notifications.</summary>
    Task<FinanceDecisionResult> RecordDecisionAsync(long staffingRequestId, int reviewerPrincipalId, FinanceDecisionPayload payload, CancellationToken ct = default);

    /// <summary>Returns all Finance decisions recorded against a request, newest first.</summary>
    Task<IEnumerable<FinanceDecisionHistoryItem>> GetHistoryAsync(long staffingRequestId, CancellationToken ct = default);
}
