using HRUC.PlatformServices.Functions.Extensions;
using HRUC.PlatformServices.Functions.Functions.Staffing.Requisition;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
 
namespace HRUC.PlatformServices.Functions.Functions.Staffing.StaffingRequest;
 
/// <summary>
/// GET /api/staffing-requests?page=1&amp;pageSize=10&amp;dateFilter=today&amp;staffCategoryId=3&amp;search=TSR
///
/// Returns a paged list of staffing requests via [staffing].[usp_GetAllStaffingRequests].
/// FinanceApprover: passes null principalName — returns all requests.
/// Other roles: passes X-User-Email — returns only that requester's requests.
///
/// Response:
///   { "success": true, "data": { "items": [...], "totalCount": 42 } }
/// </summary>
public sealed class GetStaffingRequestsFunction
{
    private readonly IRequisitionService _service;
    private readonly ILogger<GetStaffingRequestsFunction> _logger;
 
    public GetStaffingRequestsFunction(
        IRequisitionService service,
        ILogger<GetStaffingRequestsFunction> logger)
    {
        _service = service;
        _logger  = logger;
    }
 
    [Function(nameof(GetStaffingRequests))]
    public async Task<IActionResult> GetStaffingRequests(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "staffing-requests")] HttpRequest req)
    {
        var userEmail = req.Headers["X-User-Email"].FirstOrDefault() ?? string.Empty;
        var userRole  = req.Headers["X-User-Role"].FirstOrDefault()  ?? string.Empty;
 
        // X-User-Role contains comma-separated roleCodes from the DB (or legacy Entra role string).
        // null principalName → stored procedure returns all requests.
        string? principalName = CanViewAllRequests(userRole) ? null : userEmail;
 
        var filters = GetRequisitionsFunction.ParseFilters(req);
 
        try
        {
            _logger.LogInformation(
                "GetStaffingRequests by {Email} (role={Role}) page={Page} pageSize={PageSize}.",
                userEmail, userRole, filters.Page, filters.PageSize);
 
            var result = await _service.GetAllPagedAsync(principalName, filters, req.HttpContext.RequestAborted);
            return ApiResults.Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve staffing requests.");
            return ApiResults.InternalError("Unable to retrieve staffing requests.");
        }
    }
 
    private static readonly HashSet<string> _viewAllRoleCodes = new(StringComparer.OrdinalIgnoreCase)
    {
        "ADMINISTRATOR",
        "STAFFING_FINANCE_BUSINESS_PARTNER",
        "POD_REQUESTER",
        "POD_VIEWER",
        // Legacy Entra-derived fallback (no DB roles assigned)
        "FinanceApprover",
    };
 
    private static bool CanViewAllRequests(string roleHeader) =>
        roleHeader.Split(',').Any(r => _viewAllRoleCodes.Contains(r.Trim()));
}
 
 