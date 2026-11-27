namespace HRUC.Staffing.Models;

/// <summary>
/// Staffing request record read from the database.
/// Property names match the column aliases used in SQL queries in the repository.
/// TODO: Adjust properties to match your actual database schema.
/// </summary>
public sealed class StaffingRequest
{
    public int Id { get; init; }
    public string RequestNumber { get; init; } = string.Empty;
    public string RequesterId { get; init; } = string.Empty;
    public string RequesterName { get; init; } = string.Empty;
    public string Department { get; init; } = string.Empty;
    public string CostCentre { get; init; } = string.Empty;
    public string RequirementType { get; init; } = string.Empty;
    public string RequestType { get; init; } = string.Empty;
    public string EstablishmentNumber { get; init; } = string.Empty;
    public decimal EstimatedCost { get; init; }
    public string BusinessJustification { get; init; } = string.Empty;
    public bool IsUrgent { get; init; }
    public string BudgetStatus { get; init; } = string.Empty;
    public string? ExistingAgencyMember { get; init; }
    public decimal? HourlyRate { get; init; }
    public string? OtherReason { get; init; }
    public bool PreambleConfirmed { get; init; }
    public string Status { get; init; } = string.Empty;
    public DateTime SubmittedAt { get; init; }
}

/// <summary>
/// Payload received from React when creating a new staffing request.
/// RequesterEmail and RequesterName are sent by the React client from the MSAL session
/// (anonymous mode — no JWT validation on the API side for now).
/// </summary>
public sealed class CreateStaffingRequestPayload
{
    public string RequesterEmail { get; set; } = string.Empty;
    public string RequesterName { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string CostCentre { get; set; } = string.Empty;
    public string RequirementType { get; set; } = string.Empty;
    public string RequestType { get; set; } = string.Empty;
    public string EstablishmentNumber { get; set; } = string.Empty;
    public decimal EstimatedCost { get; set; }
    public string BusinessJustification { get; set; } = string.Empty;
    public bool IsUrgent { get; set; }
    public string BudgetStatus { get; set; } = string.Empty;
    public string? ExistingAgencyMember { get; set; }
    public decimal? HourlyRate { get; set; }
    public string? OtherReason { get; set; }
    public bool PreambleConfirmed { get; set; }
}
