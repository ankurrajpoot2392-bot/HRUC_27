using Microsoft.AspNetCore.Http;
using System.Security.Claims;

namespace HRUC.PlatformServices.Functions.Security;

/// <summary>
/// Reads who is calling from the validated Entra access token (set by the JWT middleware).
/// The X-User-Email header is never used here, because any client can send any value in it.
/// </summary>
public static class CallerIdentity
{
    public static Guid? GetObjectId(HttpRequest request)
    {
        var user = request.HttpContext.User;
        var claim = user.FindFirst("oid")?.Value
            ?? user.FindFirst("http://schemas.microsoft.com/identity/claims/objectidentifier")?.Value;

        return user.Identity?.IsAuthenticated == true && Guid.TryParse(claim, out var id) && id != Guid.Empty
            ? id
            : null;
    }

    private static readonly string[] EmailClaimTypes =
    {
        "preferred_username",
        ClaimTypes.Upn,
        "upn",
        ClaimTypes.Email,
        "email",
    };

    /// <summary>The caller's email from the token, or null when there is no signed in caller.</summary>
    public static string? GetEmail(HttpRequest request)
    {
        var user = request.HttpContext.User;

        if (user.Identity?.IsAuthenticated != true)
            return null;

        foreach (var claimType in EmailClaimTypes)
        {
            var value = user.FindFirst(claimType)?.Value;
            if (!string.IsNullOrWhiteSpace(value))
                return value.Trim();
        }

        return null;
    }
}
