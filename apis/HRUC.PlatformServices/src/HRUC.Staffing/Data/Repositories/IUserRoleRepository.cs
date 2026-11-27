using HRUC.Staffing.Models;

namespace HRUC.Staffing.Data.Repositories;

public interface IUserRoleRepository
{
    /// <summary>True when the email belongs to an active user who has the Application Administrator role.</summary>
    Task<bool> IsAdministratorAsync(string email, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<UserRoleRow>> ListAsync(CancellationToken cancellationToken = default);

    Task<UserRoleOptions> GetOptionsAsync(CancellationToken cancellationToken = default);

    /// <summary>Replaces the user's roles with exactly <paramref name="roleIds"/>.</summary>
    Task SetRolesAsync(int principalId, IReadOnlyCollection<int> roleIds, CancellationToken cancellationToken = default);

    /// <summary>Removes every role from the user. Returns how many assignments were removed.</summary>
    Task<int> RemoveAllRolesAsync(int principalId, CancellationToken cancellationToken = default);
}
