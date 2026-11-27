namespace HRUC.Staffing.Models;

/// <summary>
/// Returned by [staffing].[usp_Finance_RecordDecision] after a decision is recorded.
/// Carries the new history row ID plus requester context needed for in-app and email notifications.
/// </summary>
public sealed class FinanceDecisionResult
{
    public long   StaffingRequestStatusHistoryId { get; init; }
    public int    RequesterPrincipalId           { get; init; }
    public string RequestDisplayId               { get; init; } = string.Empty;
    public string RequesterEmail                 { get; init; } = string.Empty;
    public string RequesterName                  { get; init; } = string.Empty;
    public string? HRUCCode                      { get; init; }
    public string? HRUCCodes                     { get; init; }
}
