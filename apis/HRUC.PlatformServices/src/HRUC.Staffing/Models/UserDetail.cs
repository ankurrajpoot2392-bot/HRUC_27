namespace HRUC.Staffing.Models;

/// <summary>
/// One row returned by [staffing].[usp_GetUserDetailByPrinciple].
/// A user may have multiple rows — one per assigned role.
/// Property names match the column aliases in the stored procedure output.
/// </summary>
public sealed class UserDetail
{
    public int UserId { get; init; }
    public string UserEmail { get; init; } = string.Empty;
    public string? DisplayName { get; init; }
    public int RoleId { get; init; }
    public string RoleCode { get; init; } = string.Empty;
    public string RoleName { get; init; } = string.Empty;
    public string? UseCaseCode { get; init; }
}
