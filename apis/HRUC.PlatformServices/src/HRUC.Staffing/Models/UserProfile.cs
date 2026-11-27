namespace HRUC.Staffing.Models;

/// <summary>
/// User identity resolved from the validated JWT claims.
/// Values are read from the token — never from the request body.
/// </summary>
public sealed class UserProfile
{
    public required string UserId { get; init; }
    public required string TenantId { get; init; }
    public string? DisplayName { get; init; }
    public string? Email { get; init; }
    public string? FirstName { get; init; }
    public string? LastName { get; init; }
}
