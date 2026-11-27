using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.Notification;

/// <summary>
/// POST /api/notifications/mark-all-read
///
/// Marks all unread notifications for the caller as read.
/// </summary>
public sealed class MarkAllNotificationsReadFunction
{
    private readonly IInAppNotificationService _service;
    private readonly ILogger<MarkAllNotificationsReadFunction> _logger;

    public MarkAllNotificationsReadFunction(IInAppNotificationService service, ILogger<MarkAllNotificationsReadFunction> logger)
    {
        _service = service;
        _logger  = logger;
    }

    [Function(nameof(MarkAllNotificationsRead))]
    public async Task<IActionResult> MarkAllNotificationsRead(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "notifications/mark-all-read")] HttpRequest req)
    {
        var userIdStr = req.Headers["X-User-Id"].FirstOrDefault() ?? string.Empty;
        if (!int.TryParse(userIdStr, out var principalId) || principalId <= 0)
            return ApiResults.BadRequest("X-User-Id header is required.");

        try
        {
            var count = await _service.MarkAllAsReadAsync(principalId, req.HttpContext.RequestAborted);
            return ApiResults.Ok(new { markedCount = count });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to mark all notifications as read for principal {PrincipalId}.", principalId);
            return ApiResults.InternalError("Unable to mark all notifications as read.");
        }
    }
}
