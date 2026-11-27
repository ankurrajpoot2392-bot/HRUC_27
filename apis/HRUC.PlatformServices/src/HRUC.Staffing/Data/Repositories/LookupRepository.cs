using Dapper;
using HRUC.Staffing.Models;
using Microsoft.Extensions.Logging;

namespace HRUC.Staffing.Data.Repositories;

/// <summary>
/// Fetches all lookup tables in a single database round-trip using Dapper QueryMultiple.
/// Only active records (IsActive = 1) are returned.
/// </summary>
public sealed class LookupRepository : ILookupRepository
{
    private readonly IDbConnectionFactory _connectionFactory;
    private readonly ILogger<LookupRepository> _logger;

    public LookupRepository(IDbConnectionFactory connectionFactory, ILogger<LookupRepository> logger)
    {
        _connectionFactory = connectionFactory;
        _logger = logger;
    }

    public async Task<LookupData> GetAllAsync(string? entraDepartment = null, bool includeAllDepartments = false)
    {
        _logger.LogDebug("Fetching all lookup data. EntraDepartment={EntraDepartment}", entraDepartment);
        await using var connection = _connectionFactory.CreateConnection();

var parameters = new DynamicParameters();
parameters.Add("@EntraDepartment", entraDepartment);
parameters.Add("@IncludeAllDepartments", includeAllDepartments);

await using var multi = await connection.QueryMultipleAsync(
    "[staffing].[usp_GetAllLookupData]",
    parameters,
    commandType: System.Data.CommandType.StoredProcedure);

        return new LookupData
        {
            StaffCategories         = (await multi.ReadAsync<StaffCategoryItem>()).ToList(),
            Reasons                 = (await multi.ReadAsync<ReasonItem>()).ToList(),
            Positions               = (await multi.ReadAsync<PositionItem>()).ToList(),
            EstablishmentNumbers    = (await multi.ReadAsync<EstablishmentNumberItem>()).ToList(),
            Departments             = (await multi.ReadAsync<DepartmentItem>()).ToList(),
            CostCentres             = (await multi.ReadAsync<CostCentreItem>()).ToList(),
            // 7th result set: LocationDepartmentCostCentre mapping
            LocationDeptCostCentres = multi.IsConsumed
                ? []
                : (await multi.ReadAsync<LocationDeptCostCentreItem>()).ToList(),
            // 8th result set: Finance-actionable statuses
            
Statuses = multi.IsConsumed
    ? []
    : (await multi.ReadAsync<StatusItem>()).ToList(),

// 9th result set: Active field tooltips
Tooltips = multi.IsConsumed
    ? []
    : (await multi.ReadAsync<FieldTooltipItem>()).ToList(),
        };
    }
}
