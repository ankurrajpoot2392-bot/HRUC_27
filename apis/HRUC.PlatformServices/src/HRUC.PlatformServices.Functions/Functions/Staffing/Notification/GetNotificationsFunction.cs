using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.Notification;

/// <summary>
/// GET /api/notifications?unreadOnly=true
///
/// Returns in-app notifications for the caller identified by X-User-Id.
/// </summary>
public sealed class GetNotificationsFunction
{
    private readonly IInAppNotificationService _service;
    private readonly ILogger<GetNotificationsFunction> _logger;

    public GetNotificationsFunction(IInAppNotificationService service, ILogger<GetNotificationsFunction> logger)
    {
        _service = service;
        _logger  = logger;
    }

    [Function(nameof(GetNotifications))]
    public async Task<IActionResult> GetNotifications(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "notifications")] HttpRequest req)
    {
        var userIdStr = req.Headers["X-User-Id"].FirstOrDefault() ?? string.Empty;
        if (!int.TryParse(userIdStr, out var principalId) || principalId <= 0)
            return ApiResults.BadRequest("X-User-Id header is required.");

        var unreadOnly = string.Equals(req.Query["unreadOnly"], "true", StringComparison.OrdinalIgnoreCase);

        try
        {
            var notifications = await _service.GetNotificationsAsync(principalId, unreadOnly, req.HttpContext.RequestAborted);
            return ApiResults.Ok(notifications);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve notifications for principal {PrincipalId}.", principalId);
            return ApiResults.InternalError("Unable to retrieve notifications.");
        }
    }
}
