using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.Notification;

/// <summary>
/// GET /api/notifications/unread-count
///
/// Returns the number of unread in-app notifications for the caller.
/// </summary>
public sealed class GetNotificationUnreadCountFunction
{
    private readonly IInAppNotificationService _service;
    private readonly ILogger<GetNotificationUnreadCountFunction> _logger;

    public GetNotificationUnreadCountFunction(IInAppNotificationService service, ILogger<GetNotificationUnreadCountFunction> logger)
    {
        _service = service;
        _logger  = logger;
    }

    [Function(nameof(GetNotificationUnreadCount))]
    public async Task<IActionResult> GetNotificationUnreadCount(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "notifications/unread-count")] HttpRequest req)
    {
        var userIdStr = req.Headers["X-User-Id"].FirstOrDefault() ?? string.Empty;
        if (!int.TryParse(userIdStr, out var principalId) || principalId <= 0)
            return ApiResults.BadRequest("X-User-Id header is required.");

        try
        {
            var count = await _service.GetUnreadCountAsync(principalId, req.HttpContext.RequestAborted);
            return ApiResults.Ok(new { unreadCount = count });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to get unread count for principal {PrincipalId}.", principalId);
            return ApiResults.InternalError("Unable to retrieve unread count.");
        }
    }
}
