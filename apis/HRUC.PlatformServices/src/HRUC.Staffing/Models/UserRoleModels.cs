namespace HRUC.Staffing.Models;

/// <summary>
/// One row returned by [security].[usp_UserRole_List]: a user (or group) and one of their roles.
/// Column aliases in the stored procedure match these property names.
/// </summary>
public sealed class UserRoleRow
{
    public int PrincipalId { get; init; }
    public string PrincipalType { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
    public bool PrincipalIsActive { get; init; }
    public int RoleId { get; init; }
    public string RoleCode { get; init; } = string.Empty;
    public string RoleName { get; init; } = string.Empty;
}

/// <summary>A role an administrator can assign.</summary>
public sealed class RoleOption
{
    public int RoleId { get; init; }
    public string RoleCode { get; init; } = string.Empty;
    public string RoleName { get; init; } = string.Empty;
    public string? Description { get; init; }
}

/// <summary>A user or group that has no role yet and can be picked in "Assign Roles".</summary>
public sealed class PrincipalOption
{
    public int PrincipalId { get; init; }
    public string PrincipalType { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
}

public sealed class UserRoleOptions
{
    public IReadOnlyList<RoleOption> Roles { get; init; } = Array.Empty<RoleOption>();
    public IReadOnlyList<PrincipalOption> Principals { get; init; } = Array.Empty<PrincipalOption>();
}

public sealed class AssignedRole
{
    public int RoleId { get; init; }
    public string RoleCode { get; init; } = string.Empty;
    public string RoleName { get; init; } = string.Empty;
}

/// <summary>A user (or group) with all of their assigned roles, as shown in the User Role Management table.</summary>
public sealed class UserRoleAssignment
{
    public int PrincipalId { get; init; }
    public string PrincipalType { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public bool IsActive { get; init; }
    public IReadOnlyList<AssignedRole> Roles { get; init; } = Array.Empty<AssignedRole>();
}

/// <summary>Body of PUT /api/user-roles/{principalId}.</summary>
public sealed class SetUserRolesRequest
{
    public List<int>? RoleIds { get; init; }
}
