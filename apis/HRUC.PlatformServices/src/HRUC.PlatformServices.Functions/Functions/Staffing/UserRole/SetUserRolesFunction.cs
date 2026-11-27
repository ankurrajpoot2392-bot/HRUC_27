using System.Text.Json;
using HRUC.PlatformServices.Functions.Extensions;
using HRUC.PlatformServices.Functions.Security;
using HRUC.Staffing.Models;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.UserRole;

/// <summary>
/// PUT /api/user-roles/{principalId}
///
/// Replaces the user's roles with exactly the ones sent (DIB-154). Used for both assigning
/// roles and amending them. Application Administrators only.
///
/// Body:     { "roleIds": [1, 4] }
/// Response: { "success": true, "data": { "principalId": 10 } }
/// Errors:   400 no role selected or unknown role, 404 user not found.
/// </summary>
public sealed class SetUserRolesFunction
{
    private static readonly JsonSerializerOptions BodyOptions = new(JsonSerializerDefaults.Web);

    private readonly IUserRoleService _service;
    private readonly ILogger<SetUserRolesFunction> _logger;

    public SetUserRolesFunction(IUserRoleService service, ILogger<SetUserRolesFunction> logger)
    {
        _service = service;
        _logger = logger;
    }

    [Function(nameof(SetUserRoles))]
    public async Task<IActionResult> SetUserRoles(
        [HttpTrigger(AuthorizationLevel.Anonymous, "put", Route = "user-roles/{principalId:int}")] HttpRequest req,
        int principalId)
    {
        try
        {
            var denied = await AdministratorAccess.CheckAsync(req, _service, _logger);
            if (denied is not null) return denied;

            SetUserRolesRequest? body;
            try
            {
                body = await JsonSerializer.DeserializeAsync<SetUserRolesRequest>(
                    req.Body, BodyOptions, req.HttpContext.RequestAborted);
            }
            catch (JsonException)
            {
                return ApiResults.BadRequest("The request body is not valid JSON.");
            }

            await _service.SetRolesAsync(principalId, body?.RoleIds, req.HttpContext.RequestAborted);

            _logger.LogInformation(
                "Roles [{RoleIds}] set for principal {PrincipalId}.",
                string.Join(',', body?.RoleIds ?? new List<int>()), principalId);

            return ApiResults.Ok(new { principalId });
        }
        catch (UserRoleManagementException ex)
        {
            return UserRoleErrors.ToResult(ex);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to set roles for principal {PrincipalId}.", principalId);
            return ApiResults.InternalError("Unable to save the user roles.");
        }
    }
}
