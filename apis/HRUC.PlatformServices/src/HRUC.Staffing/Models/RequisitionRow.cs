using System.Text.Json.Serialization;

namespace HRUC.Staffing.Models;

/// <summary>
/// Maps columns returned by [staffing].[usp_Requisition_GetByPrinciple].
/// </summary>
public sealed class RequisitionRow
{
    public int StaffingRequestId { get; init; }
    public string? LegacyRequestId { get; init; }
    public string StatusName { get; init; } = string.Empty;
    public int RequesterPrincipalId { get; init; }
    public string StaffCategoryName { get; init; } = string.Empty;
    public string PositionName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string ReasonName { get; init; } = string.Empty;
    public string CostCode { get; init; } = string.Empty;
    public string EstablishmentNumber { get; init; } = string.Empty;
    public string? EstablishmentNumberPrefix { get; init; }
public string? EstablishmentNumberPrefixDescription { get; init; }
    public DateTime? RequestDate { get; init; }
    public string? CandidateName { get; init; }
    public string? RequestDetails { get; init; }
    public string? OtherReason { get; init; }
    public string? EstablishmentNumberComment { get; init; }
    public decimal? WeeklyHours { get; init; }
    public DateTime? StartDate { get; init; }
    public DateTime? EndDate { get; init; }
    public string? ManagerName { get; init; }
    public bool IsUrgent { get; init; }
    public DateTime? SubmittedUtc { get; init; }
    public DateTime? CreatedUtc { get; init; }
    public DateTime? ModifiedUtc { get; init; }
    public string? RequesterName { get; init; }
    public string? RequesterEmail { get; init; }
    public string? RequirementTerm { get; init; }
    public string? JobTitle { get; init; }
    public string? AgencyName { get; init; }
    public string? AuthorizedBy { get; init; }
    public string? Comments { get; init; }
    public string? RequestNumber { get; init; }
    [JsonPropertyName("hrucCode")]
    public string?  HRUCCode  { get; init; }
    [JsonPropertyName("hrucCodes")]
    public string?  HRUCCodes { get; init; }
    [JsonPropertyName("jobCount")]
    public int      JobCount  { get; init; } = 1;
    public DateTime? HistoryApprovedFrom { get; init; }
    public DateTime? HistoryApprovedTo { get; init; }
    public string? ExternalRate { get; init; }
    public string? ExternalRateUnit { get; init; }
    public string? InternalRate { get; init; }
    public string? InternalRateUnit { get; init; }
    public string? JobGroup { get; init; }
    public string? LocationCode { get; init; }
    public string? ReturnReason { get; init; }
    public string? RejectionReason { get; init; }
    public DateTime? LastStatusChangedUtc { get; init; }
    public string? FinanceReviewerName { get; init; }
    public DateTime? LastFinanceDecisionUtc { get; init; }

public bool IsRead { get; init; }
public DateTime? ExtensionApprovedFrom { get; init; }
public DateTime? ExtensionApprovedTo { get; init; }

}
