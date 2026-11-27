using HRUC.Staffing.Models;

namespace HRUC.Staffing.Services;

public interface IStaffingRequestService
{
    Task<IEnumerable<StaffingRequest>> GetAllAsync(string userEmail, string userRole);
    Task<StaffingRequest?> GetByIdAsync(int id, string userEmail, string userRole);
}
