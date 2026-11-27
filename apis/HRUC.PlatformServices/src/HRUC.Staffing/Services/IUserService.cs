using System.Security.Claims;
using HRUC.Staffing.Models;

namespace HRUC.Staffing.Services;

public interface IUserService
{
    /// <summary>
    /// Extracts the authenticated user's profile from validated JWT claims.
    /// Never reads identity from the request body.
    /// </summary>
    UserProfile GetCurrentUserProfile(ClaimsPrincipal principal);
}
