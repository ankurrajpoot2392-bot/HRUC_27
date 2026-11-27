using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.StaffingRequest;

/// <summary>
/// GET /api/staffing-requests/{id}
///
/// Returns a single staffing request by ID.
/// Identity is read from X-User-Email and X-User-Role request headers (sent by the React client).
///
/// Response:
///   Found:     { "success": true,  "data": { ... } }
///   Not found: { "success": false, "message": "Staffing request 42 not found." }
/// </summary>
public sealed class GetStaffingRequestByIdFunction
{
    private readonly IStaffingRequestService _service;
    private readonly ILogger<GetStaffingRequestByIdFunction> _logger;

    public GetStaffingRequestByIdFunction(
        IStaffingRequestService service,
        ILogger<GetStaffingRequestByIdFunction> logger)
    {
        _service = service;
        _logger = logger;
    }

    [Function(nameof(GetStaffingRequestById))]
    public async Task<IActionResult> GetStaffingRequestById(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "staffing-requests/{id:int}")] HttpRequest req,
        int id)
    {
        var userEmail = req.Headers["X-User-Email"].FirstOrDefault() ?? string.Empty;
        var userRole  = req.Headers["X-User-Role"].FirstOrDefault()  ?? string.Empty;
        var userId    = req.Headers["X-User-Id"].FirstOrDefault()    ?? string.Empty;

        try
        {
            _logger.LogInformation("GetStaffingRequestById {Id} by {Email} (userId={UserId}).", id, userEmail, userId);
            var request = await _service.GetByIdAsync(id, userEmail, userRole);
            if (request is null)
                return ApiResults.NotFound($"Staffing request {id} not found.");

            return ApiResults.Ok(request);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve staffing request {Id}.", id);
            return ApiResults.InternalError("Unable to retrieve staffing request.");
        }
    }
}
