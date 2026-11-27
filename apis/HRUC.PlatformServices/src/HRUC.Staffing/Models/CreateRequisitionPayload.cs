namespace HRUC.Staffing.Models;

/// <summary>
/// Body received from the React form when creating a new staffing requisition.
/// Dropdown fields use integer IDs from the lookup tables.
/// CostCentreId is resolved on the frontend by matching the typed cost centre code
/// against the [staffing].[CostCentre] lookup list before submission.
/// EstablishmentNumber is free text validated on the client (format: ABC-1234 or "Not applicable").
/// RequesterEmail is read from the X-User-Email header (set by the client).
/// </summary>
public sealed class CreateRequisitionPayload
{
    public int DepartmentId { get; set; }
    public int CostCentreId { get; set; }
    public string CostCentre { get; set; } = string.Empty;
    public int ReasonId { get; set; }
    public int? EstablishmentNumberId { get; set; }
    public string EstablishmentNumber { get; set; } = string.Empty;
    public int RequirementTypeId { get; set; }
    public string? OtherReason { get; set; }
    public string? ExistingAgencyMember { get; set; }
    public string? JobTitle { get; set; }
    public decimal? WeeklyHours { get; set; }
    public int JobCount { get; set; } = 1;
    public string? AgencyName { get; set; }
    public decimal? HourlyRate { get; set; }
    public string BusinessJustification { get; set; } = string.Empty;
    // public decimal EstimatedCost { get; set; }
    public int PositionId { get; set; }
    public bool PreambleConfirmed { get; set; }
    public bool IsUrgent { get; set; }

    public DateTime? StartDate    { get; set; }
    public DateTime? EndDate      { get; set; }
    public string?   AuthorisedBy { get; set; }
    public string?   Comments     { get; set; }

    // Passed by the client for notification purposes — not persisted to the DB directly.
    public string? College { get; set; }
    public string? RequesterName { get; set; }
    public string? DepartmentName { get; set; }

    // Resubmission only — blob URL stored in StaffingRequestStatusHistory.AttachmentPath.
    public string? AttachmentPath { get; set; }
}
