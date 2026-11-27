using HRUC.PlatformServices.Functions.Extensions;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Mvc;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.UserRole;

/// <summary>Turns a user role business rule failure into the matching HTTP answer.</summary>
internal static class UserRoleErrors
{
    public static IActionResult ToResult(UserRoleManagementException ex) => ex.Failure switch
    {
        UserRoleFailure.NotFound => ApiResults.NotFound(ex.Message),
        _ => ApiResults.BadRequest(ex.Message),
    };
}
