using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.Requisition;

/// <summary>
/// POST /api/requisitions/{id}
///
/// Returns the full detail of a single staffing request using
/// [staffing].[usp_Requisition_GetByRequestId].
///
/// Response:
///   200: { "success": true,  "data": { ... } }
///   404: { "success": false, "message": "Request not found." }
///   500: { "success": false, "message": "Unable to retrieve request." }
/// </summary>
public sealed class GetRequisitionByIdFunction
{
    private readonly IRequisitionService _service;
    private readonly ILogger<GetRequisitionByIdFunction> _logger;

    public GetRequisitionByIdFunction(IRequisitionService service, ILogger<GetRequisitionByIdFunction> logger)
    {
        _service = service;
        _logger  = logger;
    }

    [Function(nameof(GetRequisitionById))]
    public async Task<IActionResult> GetRequisitionById(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "requisitions/{id:int}")] HttpRequest req,
        int id)
    {
        try
        {
            var email     = req.Headers["X-User-Email"].FirstOrDefault() ?? string.Empty;
            var userIdStr = req.Headers["X-User-Id"].FirstOrDefault() ?? string.Empty;
            if (!int.TryParse(userIdStr, out var userId))
            {
                return ApiResults.InternalError("Invalid user ID.");
            }
            _logger.LogInformation("GetRequisitionById id={Id} by {Email} {UserId}.", id, email, userIdStr);
            var detail = await _service.GetByIdAsync(id, userId);

            if (detail is null)
                return ApiResults.NotFound("Request not found.");
            var userRole = req.Headers["X-User-Role"].FirstOrDefault() ?? string.Empty;
                bool isFinanceBusinessPartner = userRole
                    .Split(',')
                    .Any(role => role.Trim().Equals(
                        "STAFFING_FINANCE_BUSINESS_PARTNER",
                        StringComparison.OrdinalIgnoreCase));
                     if (isFinanceBusinessPartner)
                        {
                            var ct = req.HttpContext.RequestAborted;
 
                            await _service.MarkAsReadAsync(id, userId, ct);
                            _logger.LogInformation(
                                 "{RequestId} marked as read for user {UserId}.",
                                 id, userId);
                        }
 
            return ApiResults.Ok(detail);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve request id={Id}.", id);
            return ApiResults.InternalError("Unable to retrieve request.");
        }
    }
}
