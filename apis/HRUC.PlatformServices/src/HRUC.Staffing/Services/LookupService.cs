using HRUC.Staffing.Data.Repositories;
using HRUC.Staffing.Models;

namespace HRUC.Staffing.Services;

public sealed class LookupService : ILookupService
{
    private readonly ILookupRepository _repository;

    public LookupService(ILookupRepository repository)
    {
        _repository = repository;
    }

    public Task<LookupData> GetAllAsync(string? entraDepartment = null, bool includeAllDepartments = false) =>
        _repository.GetAllAsync(entraDepartment, includeAllDepartments);
}
