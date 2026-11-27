using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Security;

/// <summary>
/// The "Application Administrators only" rule for the user role functions (DIB-154).
/// The caller is identified from the validated Entra access token, never from a header.
/// </summary>
public static class AdministratorAccess
{
    /// <summary>Returns null when the caller is an administrator, otherwise the 401 or 403 result to send back.</summary>
    public static async Task<IActionResult?> CheckAsync(HttpRequest req, IUserRoleService service, ILogger logger)
    {
        var email = CallerIdentity.GetEmail(req);
        if (email is null)
        {
            logger.LogWarning("User role management called without a signed in identity.");
            return ApiResults.Unauthorized();
        }

        if (!await service.IsAdministratorAsync(email, req.HttpContext.RequestAborted))
        {
            logger.LogWarning("User role management denied for {Email}: not an administrator.", email);
            return ApiResults.Forbidden();
        }

        return null;
    }
}
