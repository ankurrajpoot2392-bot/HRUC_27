using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.Notification;

/// <summary>
/// POST /api/notifications/{id}/mark-read
///
/// Marks a single notification as read. Scoped to the caller's principal ID so a user
/// cannot mark another user's notification as read.
/// </summary>
public sealed class MarkNotificationReadFunction
{
    private readonly IInAppNotificationService _service;
    private readonly ILogger<MarkNotificationReadFunction> _logger;

    public MarkNotificationReadFunction(IInAppNotificationService service, ILogger<MarkNotificationReadFunction> logger)
    {
        _service = service;
        _logger  = logger;
    }

    [Function(nameof(MarkNotificationRead))]
    public async Task<IActionResult> MarkNotificationRead(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "notifications/{id:long}/mark-read")] HttpRequest req,
        long id)
    {
        var userIdStr = req.Headers["X-User-Id"].FirstOrDefault() ?? string.Empty;
        if (!int.TryParse(userIdStr, out var principalId) || principalId <= 0)
            return ApiResults.BadRequest("X-User-Id header is required.");

        try
        {
            var updated = await _service.MarkAsReadAsync(id, principalId, req.HttpContext.RequestAborted);
            return updated
                ? ApiResults.Ok(new { marked = true })
                : ApiResults.NotFound("Notification not found.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to mark notification {NotificationId} as read.", id);
            return ApiResults.InternalError("Unable to mark notification as read.");
        }
    }
}
