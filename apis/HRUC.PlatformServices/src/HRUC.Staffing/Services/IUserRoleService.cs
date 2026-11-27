using HRUC.Staffing.Models;

namespace HRUC.Staffing.Services;

public interface IUserRoleService
{
    /// <summary>True when the signed in user (by email) is an Application Administrator.</summary>
    Task<bool> IsAdministratorAsync(string email, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<UserRoleAssignment>> ListAsync(CancellationToken cancellationToken = default);

    /// <summary>Roles and unassigned users for the "Assign Roles" form.</summary>
    Task<UserRoleOptions> GetOptionsAsync(CancellationToken cancellationToken = default);

    Task SetRolesAsync(int principalId, IReadOnlyCollection<int>? roleIds, CancellationToken cancellationToken = default);

    Task RemoveAllRolesAsync(int principalId, CancellationToken cancellationToken = default);
}
