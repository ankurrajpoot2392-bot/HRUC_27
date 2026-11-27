
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Http;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Middleware;

namespace HRUC.PlatformServices.Functions.Middleware;

/// <summary>
/// Centralised JWT authentication for HTTP-triggered Azure Functions.
///
/// - Non-HTTP triggers are unaffected.
/// - HealthCheck is accessible anonymously.
/// - All other HTTP functions require a valid Entra ID access token.
/// - JWT validation uses the registered JwtBearer handler.
/// - Invalid or missing tokens return HTTP 401.
///
/// Database RBAC is enforced separately.
/// </summary>
public sealed class JwtAuthenticationMiddleware
    : IFunctionsWorkerMiddleware
{
    private static readonly HashSet<string> AnonymousFunctionNames =
        new(StringComparer.OrdinalIgnoreCase)
        {
            "HealthCheck"
        };

    public async Task Invoke(
        FunctionContext context,
        FunctionExecutionDelegate next)
    {
        var httpContext = context.GetHttpContext();

        // Non-HTTP functions: timer, queue, etc.
        if (httpContext is null)
        {
            await next(context);
            return;
        }

        // Allow genuine CORS preflight through the worker pipeline.
        // Azure Functions/App Service CORS must be configured
        // to respond with the appropriate CORS headers.
        if (HttpMethods.IsOptions(httpContext.Request.Method) &&
            httpContext.Request.Headers.ContainsKey("Origin") &&
            httpContext.Request.Headers.ContainsKey(
                "Access-Control-Request-Method"))
        {
            await next(context);
            return;
        }

        var functionName = context.FunctionDefinition.Name;

        // Explicitly approved anonymous functions.
        if (AnonymousFunctionNames.Contains(functionName))
        {
            await next(context);
            return;
        }

        // Explicitly authenticate using the JWT Bearer handler.
        // This validates the token's signature, issuer, audience,
        // lifetime and other configured token-validation rules.
        var authResult = await httpContext.AuthenticateAsync(
            JwtBearerDefaults.AuthenticationScheme);

        if (!authResult.Succeeded ||
            authResult.Principal?.Identity?.IsAuthenticated != true)
        {
            await WriteUnauthorizedResponse(httpContext);
            return;
        }

        // Make the validated user available to the Function
        // and subsequent middleware.
        httpContext.User = authResult.Principal;

        // Continue to the requested Azure Function.
        await next(context);
    }

    private static async Task WriteUnauthorizedResponse(
        HttpContext httpContext)
    {
        httpContext.Response.StatusCode =
            StatusCodes.Status401Unauthorized;

        httpContext.Response.ContentType =
            "application/json; charset=utf-8";

        await httpContext.Response.WriteAsync(
            """
            {
                "success": false,
                "message": "Unauthorized. A valid Bearer access token is required."
            }
            """);
    }
}
