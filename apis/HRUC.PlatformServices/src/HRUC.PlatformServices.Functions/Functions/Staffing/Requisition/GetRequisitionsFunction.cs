using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Models;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.Requisition;

/// <summary>
/// GET /api/requisitions?page=1&amp;pageSize=10&amp;dateFilter=today&amp;staffCategoryId=3&amp;search=TSR
///
/// Returns a paged list of staffing requests submitted by the caller.
/// Identity is read from the X-User-Email request header.
/// Calls [staffing].[usp_Requisition_GetByPrinciple] with filter + pagination params.
///
/// Response:
///   { "success": true, "data": { "items": [...], "totalCount": 42 } }
/// </summary>
public sealed class GetRequisitionsFunction
{
    private readonly IRequisitionService _service;
    private readonly ILogger<GetRequisitionsFunction> _logger;

    public GetRequisitionsFunction(IRequisitionService service, ILogger<GetRequisitionsFunction> logger)
    {
        _service = service;
        _logger = logger;
    }

    [Function(nameof(GetRequisitions))]
    public async Task<IActionResult> GetRequisitions(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "requisitions")] HttpRequest req)
    {
        var email = req.Headers["X-User-Email"].FirstOrDefault() ?? string.Empty;

        if (string.IsNullOrWhiteSpace(email))
            return ApiResults.BadRequest("X-User-Email header is required.");

        var filters = ParseFilters(req);

        try
        {
            _logger.LogInformation(
                "GetRequisitions for {Email} page={Page} pageSize={PageSize}.",
                email, filters.Page, filters.PageSize);

            var result = await _service.GetByPrincipalPagedAsync(email, filters, req.HttpContext.RequestAborted);
            return ApiResults.Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve requisitions for {Email}.", email);
            return ApiResults.InternalError("Unable to retrieve requisitions.");
        }
    }

    internal static RequisitionFilterParams ParseFilters(HttpRequest req)
    {
        _ = int.TryParse(req.Query["page"],            out var page);
        _ = int.TryParse(req.Query["pageSize"],        out var pageSize);
        _ = int.TryParse(req.Query["staffCategoryId"], out var staffCategoryId);

        var submittedFrom = req.Query["submittedFrom"].FirstOrDefault();
        var submittedTo   = req.Query["submittedTo"].FirstOrDefault();

        return new RequisitionFilterParams
        {
            Page            = Math.Max(1,   page),
            PageSize        = Math.Clamp(pageSize == 0 ? 0 : Math.Max(pageSize, 1), 0, 500),
            DateFilter      = req.Query["dateFilter"].FirstOrDefault(),
            StaffCategoryId = staffCategoryId > 0 ? staffCategoryId : null,
            Search          = req.Query["search"].FirstOrDefault(),
            SubmittedFrom   = DateTime.TryParse(submittedFrom, out _) ? submittedFrom : null,
            SubmittedTo     = DateTime.TryParse(submittedTo,   out _) ? submittedTo   : null,
        };
    }
}
