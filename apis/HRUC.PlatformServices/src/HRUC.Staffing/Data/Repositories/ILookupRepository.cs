using HRUC.Staffing.Models;

namespace HRUC.Staffing.Data.Repositories;

public interface ILookupRepository
{
    Task<LookupData> GetAllAsync(string? entraDepartment = null,  bool includeAllDepartments = false);
}
