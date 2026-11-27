using HRUC.PlatformServices.Functions.Extensions;
using HRUC.PlatformServices.Functions.Security;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.UserRole;

/// <summary>
/// DELETE /api/user-roles/{principalId}
///
/// Removes every role from the user (DIB-154). The user itself is not deleted.
/// Application Administrators only.
///
/// Response: { "success": true, "data": { "principalId": 10 } }
/// Errors:   404 user not found.
/// </summary>
public sealed class RemoveUserRolesFunction
{
    private readonly IUserRoleService _service;
    private readonly ILogger<RemoveUserRolesFunction> _logger;

    public RemoveUserRolesFunction(IUserRoleService service, ILogger<RemoveUserRolesFunction> logger)
    {
        _service = service;
        _logger = logger;
    }

    [Function(nameof(RemoveUserRoles))]
    public async Task<IActionResult> RemoveUserRoles(
        [HttpTrigger(AuthorizationLevel.Anonymous, "delete", Route = "user-roles/{principalId:int}")] HttpRequest req,
        int principalId)
    {
        try
        {
            var denied = await AdministratorAccess.CheckAsync(req, _service, _logger);
            if (denied is not null) return denied;

            await _service.RemoveAllRolesAsync(principalId, req.HttpContext.RequestAborted);

            _logger.LogInformation("All roles removed from principal {PrincipalId}.", principalId);

            return ApiResults.Ok(new { principalId });
        }
        catch (UserRoleManagementException ex)
        {
            return UserRoleErrors.ToResult(ex);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to remove roles for principal {PrincipalId}.", principalId);
            return ApiResults.InternalError("Unable to remove the user roles.");
        }
    }
}
