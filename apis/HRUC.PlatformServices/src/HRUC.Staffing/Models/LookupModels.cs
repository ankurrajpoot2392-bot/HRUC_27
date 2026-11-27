namespace HRUC.Staffing.Models;

public sealed class StaffCategoryItem
{
    public int StaffCategoryId { get; init; }
    public string StaffCategoryCode { get; init; } = string.Empty;
    public string StaffCategoryName { get; init; } = string.Empty;
}

public sealed class ReasonItem
{
    public int ReasonId { get; init; }
    public string ReasonCode { get; init; } = string.Empty;
    public string ReasonName { get; init; } = string.Empty;
    public string? ReasonPrefix { get; init; }
    public string? EstablishmentNumberPrefix { get; init; }
    public string? EstablishmentNumberPrefixDescription { get; init; }
}

public sealed class PositionItem
{
    public int PositionId { get; init; }
    public string PositionCode { get; init; } = string.Empty;
    public string PositionName { get; init; } = string.Empty;
    public string? JobGroup { get; init; }
    public int StaffCategoryId { get; init; }
}

public sealed class EstablishmentNumberItem
{
    public int EstablishmentNumberId { get; init; }
    public string EstablishmentNumber { get; init; } = string.Empty;
    public string? PostNumber { get; init; }
    public string? JobTitle { get; init; }
    public string? Description { get; init; }
    public bool IsOccupied { get; init; }
    public string? Department { get; init; }
    public int? DepartmentId { get; init; }
    public int? CostCentreId { get; init; }
}

public sealed class DepartmentItem
{
    public int DepartmentId { get; init; }
    public string DepartmentCode { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
}

public sealed class CostCentreItem
{
    public int CostCentreId { get; init; }
    public string College { get; init; } = string.Empty;
    public string JobCategory { get; init; } = string.Empty;
    public string CostCentre { get; init; } = string.Empty;
    public string SupplyType { get; init; } = string.Empty;
}

/// <summary>
/// Maps a Department to an available CostCentre via the LocationDepartmentCostCentre join table.
/// CollegeName comes from Location.LocationName (the actual campus/college name).
/// </summary>
public sealed class LocationDeptCostCentreItem
{
    public int DepartmentId { get; init; }
    public int CostCentreId { get; init; }
    public string LocationCode { get; init; } = string.Empty;
    public string CollegeName { get; init; } = string.Empty;
}

public sealed class StatusItem
{
    public int StatusId { get; init; }
    public string StatusCode { get; init; } = string.Empty;
    public string StatusName { get; init; } = string.Empty;
}

/// <summary>All lookup data returned in a single API call to minimise round trips.</summary>
public sealed class LookupData
{
    public IEnumerable<StaffCategoryItem> StaffCategories { get; init; } = [];
    public IEnumerable<ReasonItem> Reasons { get; init; } = [];
    public IEnumerable<PositionItem> Positions { get; init; } = [];
    public IEnumerable<EstablishmentNumberItem> EstablishmentNumbers { get; init; } = [];
    public IEnumerable<DepartmentItem> Departments { get; init; } = [];
    public IEnumerable<CostCentreItem> CostCentres { get; init; } = [];
    public IEnumerable<LocationDeptCostCentreItem> LocationDeptCostCentres { get; init; } = [];
    public IEnumerable<StatusItem> Statuses { get; init; } = [];

    public IEnumerable<FieldTooltipItem> Tooltips { get; init; } = [];
}

public sealed class FieldTooltipItem
{
    public string FieldKey { get; init; } = string.Empty;
    public string TooltipText { get; init; } = string.Empty;
}