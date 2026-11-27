using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.Requisition;

/// <summary>
/// GET /api/requisitions/{id}/approval-history
///
/// Returns all Finance decisions recorded against a staffing request, newest first.
///
/// Response:
///   200: { "success": true, "data": [ { ... } ] }
///   500: { "success": false, "message": "Unable to retrieve approval history." }
/// </summary>
public sealed class GetApprovalHistoryFunction
{
    private readonly IFinanceDecisionService _service;
    private readonly ILogger<GetApprovalHistoryFunction> _logger;

    public GetApprovalHistoryFunction(IFinanceDecisionService service, ILogger<GetApprovalHistoryFunction> logger)
    {
        _service = service;
        _logger  = logger;
    }

    [Function(nameof(GetApprovalHistory))]
    public async Task<IActionResult> GetApprovalHistory(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "requisitions/{id:long}/approval-history")] HttpRequest req,
        long id)
    {
        try
        {
            var history = await _service.GetHistoryAsync(id, req.HttpContext.RequestAborted);
            return ApiResults.Ok(history);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve approval history for request {Id}.", id);
            return ApiResults.InternalError("Unable to retrieve approval history.");
        }
    }
}
