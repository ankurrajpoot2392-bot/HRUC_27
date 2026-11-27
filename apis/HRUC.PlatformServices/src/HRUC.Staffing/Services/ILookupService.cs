using HRUC.Staffing.Models;

namespace HRUC.Staffing.Services;

public interface ILookupService
{
    Task<LookupData> GetAllAsync(string? entraDepartment = null, bool includeAllDepartments = false);
}
