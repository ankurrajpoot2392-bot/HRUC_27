using HRUC.PlatformServices.Functions.Extensions;
using HRUC.PlatformServices.Functions.Security;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.UserRole;

/// <summary>
/// GET /api/user-roles/options
///
/// Returns what the "Assign Roles" form needs (DIB-154): the active roles, and the users and
/// groups that have no role yet. Application Administrators only.
///
/// Response: { "success": true, "data": { "roles": [ ... ], "principals": [ ... ] } }
/// </summary>
public sealed class GetUserRoleOptionsFunction
{
    private readonly IUserRoleService _service;
    private readonly ILogger<GetUserRoleOptionsFunction> _logger;

    public GetUserRoleOptionsFunction(IUserRoleService service, ILogger<GetUserRoleOptionsFunction> logger)
    {
        _service = service;
        _logger = logger;
    }

    [Function(nameof(GetUserRoleOptions))]
    public async Task<IActionResult> GetUserRoleOptions(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "user-roles/options")] HttpRequest req)
    {
        try
        {
            var denied = await AdministratorAccess.CheckAsync(req, _service, _logger);
            if (denied is not null) return denied;

            var options = await _service.GetOptionsAsync(req.HttpContext.RequestAborted);
            return ApiResults.Ok(options);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to load user role options.");
            return ApiResults.InternalError("Unable to retrieve user role options.");
        }
    }
}
