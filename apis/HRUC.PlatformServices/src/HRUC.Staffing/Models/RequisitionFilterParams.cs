namespace HRUC.Staffing.Models;

public sealed class RequisitionFilterParams
{
    public string? DateFilter      { get; init; }  // null | today | this_week | this_month | last_3_months
    public int?    StaffCategoryId { get; init; }  // null = all categories
    public string? Search          { get; init; }  // null = no text search
    public int     Page            { get; init; } = 1;
    public int     PageSize        { get; init; } = 10;  // 0 = all rows (used for export)
 public string? SubmittedFrom   { get; init; }  // YYYY-MM-DD inclusive lower bound on SubmittedUtc
    public string? SubmittedTo     { get; init; }  // YYYY-MM-DD inclusive upper bound on SubmittedUtc
}

