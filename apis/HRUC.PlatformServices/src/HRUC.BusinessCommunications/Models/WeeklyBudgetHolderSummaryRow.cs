using System.ComponentModel.DataAnnotations;

namespace HRUC.BusinessCommunications.Models;

public sealed record WeeklyBudgetHolderSummaryRow
{
    [Display(Name = "Cost Centre")]
    public string CostCentreCode { get; init; } = string.Empty;
    [Display(Name = "Location", AutoGenerateField = false)]
    public string LocationCode { get; init; } = string.Empty;
    [Display(Name = "Request ID")]
    public string StaffingRequestId { get; init; } = string.Empty;
    [Display(Name = "Requester Name")]
    public string RequesterName { get; init; } = string.Empty;
    [Display(Name = "Requester Email")]
    public string RequesterId { get; init; } = string.Empty;
    [Display(Name = "Budget Holder Name", AutoGenerateField = false)]
    public string RecipientName { get; init; } = string.Empty;
    [Display(Name = "Budget Holder Email", AutoGenerateField = false)]
    public string RecipientId { get; init; } = string.Empty;
    [Display(Name = "Budget Holder Responsibilities", AutoGenerateField = false)]
    public string RecipientResponsibility { get; init; } = string.Empty;
    [Display(Name = "HRUC Code")]
    public string? HRUCCode { get; init; }
    [Display(Name = "Status")]
    public string StatusName { get; init; } = string.Empty;
    [Display(Name = "Staff Category")]
    public string StaffCategoryName { get; init; } = string.Empty;
    [Display(Name = "Job Title")]
    public string? JobTitle { get; init; }
    [Display(Name = "Job Count")]
    public int? JobCount { get; init; }
    [Display(Name = "Department")]
    public string DepartmentName { get; init; } = string.Empty;
    public string Reason { get; init; } = string.Empty;
    [Display(Name = "Weekly Hours")]
    public decimal? WeeklyHours { get; init; }
    [Display(Name = "Approved From")]
    public DateTime? ApprovedFrom { get; init; }
    [Display(Name = "Approved To")]
    public DateTime? ApprovedTo { get; init; }
    [Display(Name = "Position")]
    public string PositionName { get; init; } = string.Empty;
    [Display(Name = "Minimum Internal Rate")]
    public decimal? InternalRateMin { get; init; }
    [Display(Name = "Maximum Internal Rate")]
    public decimal? InternalRateMax { get; init; }
    [Display(Name = "Internal Rate Unit")]
    public string? InternalRateUnit { get; init; }
    [Display(Name = "Minimum External Rate")]
    public decimal? ExternalRateMin { get; init; }
    [Display(Name = "Maximum External Rate")]
    public decimal? ExternalRateMax { get; init; }
    [Display(Name = "External Rate Unit")]
    public string? ExternalRateUnit { get; init; }
}
