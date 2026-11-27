namespace HRUC.Staffing.Services;

public enum UserRoleFailure
{
    /// <summary>The request is not valid (HTTP 400).</summary>
    Validation,

    /// <summary>The user or group does not exist (HTTP 404).</summary>
    NotFound,
}

/// <summary>
/// Expected business rule failure while managing user roles.
/// The HTTP layer turns it into a 400 or 404 with <see cref="Exception.Message"/> shown to the administrator.
/// </summary>
public sealed class UserRoleManagementException : Exception
{
    public UserRoleFailure Failure { get; }

    public UserRoleManagementException(UserRoleFailure failure, string message)
        : base(message)
    {
        Failure = failure;
    }
}
