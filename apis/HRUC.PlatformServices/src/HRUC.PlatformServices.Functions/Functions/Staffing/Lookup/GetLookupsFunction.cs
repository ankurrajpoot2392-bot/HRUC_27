using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.Lookup;

public sealed class GetLookupsFunction
{
    private readonly ILookupService _service;
    private readonly IUserDetailService _userDetailService;
    private readonly ILogger<GetLookupsFunction> _logger;

    public GetLookupsFunction(
        ILookupService service,
        IUserDetailService userDetailService,
        ILogger<GetLookupsFunction> logger)
    {
        _service = service;
        _userDetailService = userDetailService;
        _logger = logger;
    }

    [Function(nameof(GetLookups))]
    public async Task<IActionResult> GetLookups(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "lookups")]
        HttpRequest req)
    {
        try
        {
            // Use the existing application identity header.
            var email = req.Headers["X-User-Email"]
                .FirstOrDefault()?.Trim();

            if (string.IsNullOrWhiteSpace(email))
                return ApiResults.BadRequest("X-User-Email header is required.");

            // Retrieve the user's assigned database roles.
            var assignedRoles =
                await _userDetailService.GetByEmailAsync(email);

            // Read the currently selected application role.
            var activeRoleCode = req.Headers["X-User-Role"]
                .FirstOrDefault()?.Trim();

            // Only Cross Department Requester can select any department.
            var canSelectAnyDepartment =
                string.Equals(
                    activeRoleCode,
                    "STAFFING_CROSSDEPT_REQUESTER",
                    StringComparison.OrdinalIgnoreCase)
                && assignedRoles.Any(role =>
                    string.Equals(
                        role.RoleCode,
                        "STAFFING_CROSSDEPT_REQUESTER",
                        StringComparison.OrdinalIgnoreCase));

            var includeAllDepartments = canSelectAnyDepartment;

            var entraDepartment = req.Query["dept"].FirstOrDefault();

            _logger.LogInformation(
                "GetLookups: Email={Email}, ActiveRole={ActiveRole}, IncludeAllDepartments={IncludeAll}",
                email,
                activeRoleCode,
                includeAllDepartments);

            var data = await _service.GetAllAsync(
                entraDepartment,
                includeAllDepartments);

            return ApiResults.Ok(data);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve lookup data.");
            return ApiResults.InternalError(
                "Unable to retrieve lookup data.");
        }
    }
}