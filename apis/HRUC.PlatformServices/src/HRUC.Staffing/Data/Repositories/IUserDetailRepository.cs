using HRUC.Staffing.Models;

namespace HRUC.Staffing.Data.Repositories;

public interface IUserDetailRepository
{
    Task<IEnumerable<UserDetail>> GetByEmailAsync(string email);
    Task<int?> GetActiveUserIdAsync(Guid objectId, string? email, CancellationToken ct = default);
    Task<List<UserDetail>> GetApproverEmailAsync();
}
