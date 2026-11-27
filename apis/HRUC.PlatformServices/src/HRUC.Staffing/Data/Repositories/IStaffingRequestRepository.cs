using HRUC.Staffing.Models;

namespace HRUC.Staffing.Data.Repositories;

public interface IStaffingRequestRepository
{
    Task<IEnumerable<StaffingRequest>> GetAllAsync(string? requesterIdFilter = null);
    Task<StaffingRequest?> GetByIdAsync(int id);
    Task<StaffingRequest> CreateAsync(string requesterId, string requesterName, CreateStaffingRequestPayload payload);
}
