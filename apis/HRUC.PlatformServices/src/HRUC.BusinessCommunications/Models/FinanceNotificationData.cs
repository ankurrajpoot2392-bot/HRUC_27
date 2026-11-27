using System.ComponentModel.DataAnnotations;

namespace HRUC.BusinessCommunications.Models;
public record FinanceNotificationData
{
     [Display(Name = "Request ID")]
    public int StaffingRequestId { get; set; }

    // Dates formatted as dd/MM/yyyy HH:mm in SQL
     [Display(Name = "Created Date")]
    public string CreatedDate { get; set; } = string.Empty;
     [Display(Name = "Last Updated Date")]
    public string? ChangedDate { get; set; }

    // Requester
     [Display(Name = "Requester Name")]
    public string DisplayName { get; set; } = string.Empty;
     [Display(Name = "Requester Email Id")]
    public string PrincipalName { get; set; } = string.Empty;

    // Status
     [Display(Name = "Status")]
    public string StatusName { get; set; } = string.Empty;

    // Staffing details
     [Display(Name = "HRUC Code")]
    public string? HRUCCode { get; set; }
     [Display(Name = "Staff Category")]
    public string? StaffCategoryName { get; set; }
     [Display(Name = "Position")]
    public string? PositionName { get; set; }
     [Display(Name = "Job Count")]
    public int JobCount { get; set; }
     [Display(Name = "Department")]
    public string? DepartmentName { get; set; }

    // Reason
     [Display(Name = "Reason")]
    public string? Reason { get; set; }

    // Working hours and approved dates
     [Display(Name = "Weekly Hours")]
    public decimal? WeeklyHours { get; set; }
     [Display(Name = "Approved From")]
    public DateTime? ApprovedFrom { get; set; }
     [Display(Name = "Approved To")]
    public DateTime? ApprovedTo { get; set; }

    // Financial details
     [Display(Name = "Internal Rate")]
    public decimal? InternalRate { get; set; }
     [Display(Name = "Internal Rate Unit")]
    public string? InternalRateUnit { get; set; }
     [Display(Name = "External Rate")]
    public decimal? ExternalRate { get; set; }
     [Display(Name = "External Rate Unit")]
    public string? ExternalRateUnit { get; set; }
}