using System.Security.Claims;
using HRUC.Staffing.Models;

namespace HRUC.Staffing.Services;

/// <summary>
/// Reads user identity from validated JWT claims provided by Microsoft.Identity.Web.
/// All values come from the token — the request body is never trusted for identity.
///
/// Standard Entra ID claim names used:
///   oid  / objectidentifier  — unique object ID within the tenant
///   tid  / tenantid          — tenant ID
///   name                     — display name
///   preferred_username / upn — user principal name (email)
///   given_name               — first name
///   family_name              — last name
/// </summary>
public sealed class UserService : IUserService
{
    public UserProfile GetCurrentUserProfile(ClaimsPrincipal principal)
    {
        var userId = principal.FindFirstValue("oid")
            ?? principal.FindFirstValue("http://schemas.microsoft.com/identity/claims/objectidentifier")
            ?? throw new InvalidOperationException("OID claim not found in token. Ensure the Azure Function App Registration exposes the oid claim.");

        var tenantId = principal.FindFirstValue("tid")
            ?? principal.FindFirstValue("http://schemas.microsoft.com/identity/claims/tenantid")
            ?? string.Empty;

        var displayName = principal.FindFirstValue("name");

        var email = principal.FindFirstValue("preferred_username")
            ?? principal.FindFirstValue("email")
            ?? principal.FindFirstValue("upn");

        var firstName = principal.FindFirstValue("given_name");
        var lastName = principal.FindFirstValue("family_name");

        return new UserProfile
        {
            UserId = userId,
            TenantId = tenantId,
            DisplayName = displayName,
            Email = email,
            FirstName = firstName,
            LastName = lastName,
        };
    }
}
