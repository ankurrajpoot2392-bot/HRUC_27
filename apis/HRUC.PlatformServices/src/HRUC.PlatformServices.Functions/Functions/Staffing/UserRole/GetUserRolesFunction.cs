using HRUC.PlatformServices.Functions.Extensions;
using HRUC.PlatformServices.Functions.Security;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.UserRole;

/// <summary>
/// GET /api/user-roles
///
/// Lists the users and groups that have at least one role, with their roles (DIB-154).
/// Application Administrators only: no sign in gives 401, a non administrator gives 403.
///
/// Response: { "success": true, "data": [ { "principalId": 1, "name": "...", "email": "...", "isActive": true, "roles": [ ... ] } ] }
/// </summary>
public sealed class GetUserRolesFunction
{
    private readonly IUserRoleService _service;
    private readonly ILogger<GetUserRolesFunction> _logger;

    public GetUserRolesFunction(IUserRoleService service, ILogger<GetUserRolesFunction> logger)
    {
        _service = service;
        _logger = logger;
    }

    [Function(nameof(GetUserRoles))]
    public async Task<IActionResult> GetUserRoles(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "user-roles")] HttpRequest req)
    {
        try
        {
            var denied = await AdministratorAccess.CheckAsync(req, _service, _logger);
            if (denied is not null) return denied;

            var assignments = await _service.ListAsync(req.HttpContext.RequestAborted);
            return ApiResults.Ok(assignments);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to load user roles.");
            return ApiResults.InternalError("Unable to retrieve user roles.");
        }
    }
}
