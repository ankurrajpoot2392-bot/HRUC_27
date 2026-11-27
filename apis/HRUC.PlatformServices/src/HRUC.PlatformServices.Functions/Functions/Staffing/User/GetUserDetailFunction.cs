using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.User;

/// <summary>
/// GET /api/users/detail
///
/// Returns the caller's DB profile — UserId, DisplayName, and all assigned roles (one row per role).
/// Called by the React app immediately after login to load DB-side identity and permissions.
///
/// Identity source: X-User-Email request header (sent by the React MSAL client).
///
/// Response:
///   User found:     { "success": true,  "data": [ { "userId": 1, "roleCode": "Administrator", ... }, ... ] }
///   User not found: { "success": true,  "data": [] }
///   Missing header: { "success": false, "message": "X-User-Email header is required." }
/// </summary>
public sealed class GetUserDetailFunction
{
    private readonly IUserDetailService _service;
    private readonly ILogger<GetUserDetailFunction> _logger;

    public GetUserDetailFunction(IUserDetailService service, ILogger<GetUserDetailFunction> logger)
    {
        _service = service;
        _logger = logger;
    }

    [Function(nameof(GetUserDetail))]
    public async Task<IActionResult> GetUserDetail(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "users/detail")] HttpRequest req)
    {
        var email = req.Headers["X-User-Email"].FirstOrDefault() ?? string.Empty;

        if (string.IsNullOrWhiteSpace(email))
        {
            _logger.LogWarning("GetUserDetail called without X-User-Email header.");
            return ApiResults.BadRequest("X-User-Email header is required.");
        }

        try
        {
            var detail = await _service.GetByEmailAsync(email);
            _logger.LogInformation("User detail fetched for {Email}.", email);
            return ApiResults.Ok(detail);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to fetch user detail for {Email}.", email);
            return ApiResults.InternalError("Unable to retrieve user detail.");
        }
    }
}
