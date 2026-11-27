namespace HRUC.Staffing.Models;

/// <summary>
/// Result row returned by [staffing].[usp_Requisition_GetByRequestId].
/// All joined lookup names are resolved by the SP — no secondary queries needed.
/// </summary>
public sealed class StaffingRequestDetail
{
   public int StaffingRequestId { get; init; }
    public string? LegacyRequestId { get; init; }
    public string StatusName { get; init; } = string.Empty;
    public int RequesterPrincipalId { get; init; }
    public string? RequesterName { get; init; }
    public string? StaffCategoryName { get; init; }
    public string PositionName { get; init; } = string.Empty;
    public string? JobGroup { get; init; }
    public string DepartmentName { get; init; } = string.Empty;
    public string ReasonName { get; init; } = string.Empty;
    public string? EstablishmentNumberPrefix { get; init; }

    public string? EstablishmentNumberPrefixDescription { get; init; }
    public string CostCode { get; init; } = string.Empty;
    public string? EstablishmentNumber { get; init; }
    public DateTime? RequestDate { get; init; }
    public string? CandidateName { get; init; }
    public string? RequestDetails { get; init; }
    public string? EstablishmentNumberComment { get; init; }
    public decimal? WeeklyHours { get; init; }
    public int JobCount { get; init; } = 1;
    public DateTime? StartDate { get; init; }
    public DateTime? EndDate { get; init; }
    public string? ManagerName { get; init; }
    public bool IsUrgent { get; init; }
    public DateTime? SubmittedUtc { get; init; }
    public DateTime? CreatedUtc { get; init; }
    public DateTime? ModifiedUtc { get; init; }
    public string? RequirementTerm { get; init; }
    public string? JobTitle { get; init; }
    public string? AgencyName { get; init; }
    public string? Comments { get; init; }
    public string? AuthorisedBy { get; init; }
    public decimal? EstimatedCost { get; init; }
    public string?    HRUCCode            { get; init; }
    public string?    HRUCCodes           { get; init; }
    public string?    LocationCode        { get; init; }
    public DateTime?  HistoryApprovedFrom { get; init; }
    public DateTime?  HistoryApprovedTo   { get; init; }
    public string?    HistoryComments     { get; init; }

    // ── Latest Finance decision fields (from StaffingRequestApproval) ──────────
    /// <summary>Decision code of the most recent Finance decision (APPROVE / RETURN / REJECT / OUT_OF_BUDGET).</summary>
    public string?   LatestDecisionCode   { get; init; }
    /// <summary>Visible to Requester: the reason given when the request was Returned or Rejected.</summary>
    public string?   DecisionReason       { get; init; }
    public DateTime? ApprovedFromDate     { get; init; }
    public DateTime? ApprovedToDate       { get; init; }
    public string?   FinanceReviewerName  { get; init; }
    public DateTime? FinanceDecisionUtc   { get; init; }

    public DateTime? ExtensionFromDate { get; init; }
    public DateTime? ExtensionToDate   { get; init; }

    // ── Rate ranges (not exposed to Requesters) ──────────────────────────────
    public string? ExternalRate     { get; init; }
    public string? ExternalRateUnit { get; init; }
    public string? InternalRate     { get; init; }
    public string? InternalRateUnit { get; init; }
}
