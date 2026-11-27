using HRUC.Staffing.Models;

namespace HRUC.Staffing.Services;

public interface IUserDetailService
{
    /// <summary>
    /// Returns all role assignments for the given email from the database.
    /// Returns an empty collection when the user is not found or has no roles.
    /// </summary>
    Task<IEnumerable<UserDetail>> GetByEmailAsync(string email);
    Task<int?> GetActiveUserIdAsync(Guid objectId, string? email, CancellationToken ct = default);
    Task<List<UserDetail>> GetApproversAsync();
}
