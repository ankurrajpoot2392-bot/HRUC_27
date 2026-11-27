using HRUC.Staffing.Data.Repositories;
using HRUC.Staffing.Models;

namespace HRUC.Staffing.Services;

/// <summary>
/// Rules for managing role assignments (DIB-154).
/// The function layer asks <see cref="IsAdministratorAsync"/> before calling anything else here.
/// </summary>
public sealed class UserRoleService : IUserRoleService
{
    private readonly IUserRoleRepository _repository;

    public UserRoleService(IUserRoleRepository repository)
    {
        _repository = repository;
    }

    public Task<bool> IsAdministratorAsync(string email, CancellationToken cancellationToken = default) =>
        string.IsNullOrWhiteSpace(email)
            ? Task.FromResult(false)
            : _repository.IsAdministratorAsync(email, cancellationToken);

    public async Task<IReadOnlyList<UserRoleAssignment>> ListAsync(CancellationToken cancellationToken = default)
    {
        var rows = await _repository.ListAsync(cancellationToken);

        return rows
            .GroupBy(row => row.PrincipalId)
            .Select(group =>
            {
                var first = group.First();
                return new UserRoleAssignment
                {
                    PrincipalId = group.Key,
                    PrincipalType = first.PrincipalType,
                    Name = first.DisplayName,
                    Email = first.Email,
                    IsActive = first.PrincipalIsActive,
                    Roles = group
                        .Select(row => new AssignedRole { RoleId = row.RoleId, RoleCode = row.RoleCode, RoleName = row.RoleName })
                        .ToList(),
                };
            })
            .ToList();
    }

    public Task<UserRoleOptions> GetOptionsAsync(CancellationToken cancellationToken = default) =>
        _repository.GetOptionsAsync(cancellationToken);

    public async Task SetRolesAsync(int principalId, IReadOnlyCollection<int>? roleIds, CancellationToken cancellationToken = default)
    {
        if (roleIds is null || roleIds.Count == 0)
            throw new UserRoleManagementException(UserRoleFailure.Validation, "Select at least one role.");

        var requested = roleIds.Distinct().ToList();

        var options = await _repository.GetOptionsAsync(cancellationToken);
        var availableIds = options.Roles.Select(role => role.RoleId).ToHashSet();

        if (requested.Any(id => !availableIds.Contains(id)))
            throw new UserRoleManagementException(UserRoleFailure.Validation, "One or more selected roles are not available.");

        await _repository.SetRolesAsync(principalId, requested, cancellationToken);
    }

    public Task RemoveAllRolesAsync(int principalId, CancellationToken cancellationToken = default) =>
        _repository.RemoveAllRolesAsync(principalId, cancellationToken);
}
