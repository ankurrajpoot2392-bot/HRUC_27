using System.Text.Json.Serialization;

namespace HRUC.Staffing.Models;

/// <summary>
/// One Finance decision row returned by [staffing].[usp_Finance_GetApprovalHistory].
/// Represents a single recorded Finance review decision against a staffing request.
/// </summary>
public sealed class FinanceDecisionHistoryItem
{
    public long   StaffingRequestStatusHistoryId { get; init; }
    public string DecisionCode                   { get; init; } = string.Empty;
    public string? DecisionReason                { get; init; }
    public DateTime? ApprovedFromDate            { get; init; }
    public DateTime? ApprovedToDate              { get; init; }
    public DateTime? DecisionUtc                 { get; init; }
    public string?   ReviewerName                { get; init; }
    public int?      ReviewerPrincipalId         { get; init; }
    [JsonIgnore]
    public string?   AttachmentPath              { get; init; }
    public bool      HasAttachment               => !string.IsNullOrWhiteSpace(AttachmentPath);
    public DateTime? ApprovedExtensionFromDate   { get; init; }
    public DateTime? ApprovedExtensionToDate     { get; init; }
}
