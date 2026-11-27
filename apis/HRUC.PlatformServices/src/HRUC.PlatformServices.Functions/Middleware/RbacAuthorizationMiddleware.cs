
using System.Security.Claims;
using HRUC.PlatformServices.Functions.Security;
using Microsoft.AspNetCore.Http;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Middleware;

namespace HRUC.PlatformServices.Functions.Middleware;



public sealed class RbacAuthorizationMiddleware
    : IFunctionsWorkerMiddleware
{
    private readonly IRbacPermissionService _permissionService;

    public RbacAuthorizationMiddleware(
        IRbacPermissionService permissionService)
    {
        _permissionService = permissionService;
    }

    // These names must match the existing Permission table.
    // Extend the mapping to cover every protected HTTP Function.
    private static readonly Dictionary<string, string> Permissions =
        new(StringComparer.OrdinalIgnoreCase)
        {
            ["GetStaffingRequests"] = "Staffing.View",
            ["GetStaffingRequestById"] = "Staffing.View",
            ["CreateStaffingRequest"] = "Staffing.Create",

            ["GetRequisitions"] = "Requisition.View",
            ["GetRequisitionById"] = "Requisition.View",
            ["CreateRequisition"] = "Requisition.Create",
            ["ResubmitRequisition"] = "Requisition.Resubmit",

            ["GetUserDetail"] = "Users.View",
            ["GetCurrentUser"] = "Users.View",

            ["GetLookups"] = "Lookups.View",

            ["GetNotifications"] = "Notifications.View",
            ["GetNotificationUnreadCount"] = "Notifications.View",
            ["MarkNotificationRead"] = "Notifications.Update",
            ["MarkAllNotificationsRead"] = "Notifications.Update",

            ["RecordFinanceDecision"] = "Finance.Decide",
            ["GetApprovalHistory"] = "Approval.View",

            ["UploadAttachment"] = "Attachment.Upload"
        };

    public async Task Invoke(
        FunctionContext context,
        FunctionExecutionDelegate next)
    {
        var httpContext = context.GetHttpContext();

        // Non-HTTP triggers are not subject to user RBAC.
        if (httpContext is null)
        {
            await next(context);
            return;
        }

        var functionName = context.FunctionDefinition.Name;

        // Public health endpoint.
        if (string.Equals(
            functionName,
            "HealthCheck",
            StringComparison.OrdinalIgnoreCase))
        {
            await next(context);
            return;
        }

        // JWT middleware must have authenticated the request.
        if (httpContext.User.Identity?.IsAuthenticated != true)
        {
            await WriteError(
                httpContext,
                StatusCodes.Status401Unauthorized,
                "Unauthorized.");
            return;
        }

        // Deny by default when no permission is configured.
        if (!Permissions.TryGetValue(
            functionName,
            out var requiredPermission))
        {
            await WriteError(
                httpContext,
                StatusCodes.Status403Forbidden,
                "Access denied.");
            return;
        }

        // Use immutable Entra identity claims.
        var userObjectId =
            httpContext.User.FindFirst("oid")?.Value ??
            httpContext.User.FindFirst(
                "http://schemas.microsoft.com/identity/claims/objectidentifier"
            )?.Value;

        var tenantId =
            httpContext.User.FindFirst("tid")?.Value ??
            httpContext.User.FindFirst(
                "http://schemas.microsoft.com/identity/claims/tenantid"
            )?.Value;

        if (!Guid.TryParse(userObjectId, out _) ||
            !Guid.TryParse(tenantId, out _))
        {
            await WriteError(
                httpContext,
                StatusCodes.Status403Forbidden,
                "Access denied.");
            return;
        }

        // Validate permission against the existing SQL RBAC.
        var authorised = await _permissionService
            .HasPermissionAsync(
                tenantId!,
                userObjectId!,
                requiredPermission,
                httpContext.RequestAborted);

        if (!authorised)
        {
            await WriteError(
                httpContext,
                StatusCodes.Status403Forbidden,
                "You do not have permission to perform this action.");
            return;
        }

        await next(context);
    }

    private static async Task WriteError(
        HttpContext httpContext,
        int statusCode,
        string message)
    {
        httpContext.Response.StatusCode = statusCode;
        httpContext.Response.ContentType = "application/json";

        await httpContext.Response.WriteAsJsonAsync(
            new
            {
                success = false,
                message
            });
    }
}
