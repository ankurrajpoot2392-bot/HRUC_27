using System.Security.Claims;
using System.Text;
using System.Text.Json;
using HRUC.PlatformServices.Functions.Functions.Staffing.UserRole;
using HRUC.Staffing.Models;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace HRUC.PlatformServices.Tests;

public sealed class UserRoleManagementFunctionsTests
{
    private const string AdminEmail = "admin@example.test";
    private const string RolesJson = """{ "roleIds": [1] }""";

    [Fact]
    public async Task EveryFunctionReturns401WhenNobodyIsSignedIn()
    {
        var service = new FakeService();

        Assert.Equal(401, Status(await GetList(service).GetUserRoles(Request(signedInAs: null))));
        Assert.Equal(401, Status(await GetOptions(service).GetUserRoleOptions(Request(signedInAs: null))));
        Assert.Equal(401, Status(await Set(service).SetUserRoles(Request(RolesJson, signedInAs: null), 10)));
        Assert.Equal(401, Status(await Remove(service).RemoveUserRoles(Request(signedInAs: null), 10)));
        Assert.Null(service.SetRoleIds);
        Assert.Null(service.RemovedPrincipalId);
    }

    [Fact]
    public async Task EveryFunctionReturns403ForANonAdministrator()
    {
        var service = new FakeService();
        const string notAdmin = "requester@example.test";

        Assert.Equal(403, Status(await GetList(service).GetUserRoles(Request(signedInAs: notAdmin))));
        Assert.Equal(403, Status(await GetOptions(service).GetUserRoleOptions(Request(signedInAs: notAdmin))));
        Assert.Equal(403, Status(await Set(service).SetUserRoles(Request(RolesJson, signedInAs: notAdmin), 10)));
        Assert.Equal(403, Status(await Remove(service).RemoveUserRoles(Request(signedInAs: notAdmin), 10)));
        Assert.Null(service.SetRoleIds);
        Assert.Null(service.RemovedPrincipalId);
    }

    [Fact]
    public async Task ASpoofedEmailHeaderDoesNotGrantAccess()
    {
        var result = await GetList(new FakeService())
            .GetUserRoles(Request(signedInAs: "requester@example.test", spoofedHeader: AdminEmail));

        Assert.Equal(403, Status(result));
    }

    [Fact]
    public async Task ListReturnsAssignments()
    {
        var result = Assert.IsType<ContentResult>(await GetList(new FakeService()).GetUserRoles(Request()));

        Assert.Equal(200, result.StatusCode);
        using var body = JsonDocument.Parse(result.Content!);
        Assert.True(body.RootElement.GetProperty("success").GetBoolean());
        Assert.Equal(JsonValueKind.Array, body.RootElement.GetProperty("data").ValueKind);
    }

    [Fact]
    public async Task OptionsReturnRolesAndUsers()
    {
        var result = Assert.IsType<ContentResult>(await GetOptions(new FakeService()).GetUserRoleOptions(Request()));

        Assert.Equal(200, result.StatusCode);
        using var body = JsonDocument.Parse(result.Content!);
        var data = body.RootElement.GetProperty("data");
        Assert.Equal(JsonValueKind.Array, data.GetProperty("roles").ValueKind);
        Assert.Equal(JsonValueKind.Array, data.GetProperty("principals").ValueKind);
    }

    [Fact]
    public async Task SetPassesThePrincipalAndRoleIdsToTheService()
    {
        var service = new FakeService();

        var result = await Set(service).SetUserRoles(Request("""{ "roleIds": [1, 2] }"""), 10);

        Assert.Equal(200, Status(result));
        Assert.Equal(10, service.SetPrincipalId);
        Assert.Equal(new[] { 1, 2 }, service.SetRoleIds);
    }

    [Fact]
    public async Task SetRejectsInvalidJson()
    {
        var service = new FakeService();

        var result = await Set(service).SetUserRoles(Request("{ not json"), 10);

        Assert.Equal(400, Status(result));
        Assert.Null(service.SetRoleIds);
    }

    [Fact]
    public async Task RemoveCallsTheServiceAndReturnsOk()
    {
        var service = new FakeService();

        var result = await Remove(service).RemoveUserRoles(Request(), 10);

        Assert.Equal(200, Status(result));
        Assert.Equal(10, service.RemovedPrincipalId);
    }

    [Theory]
    [InlineData(UserRoleFailure.Validation, 400)]
    [InlineData(UserRoleFailure.NotFound, 404)]
    public async Task BusinessRuleFailuresBecomeTheMatchingHttpStatus(UserRoleFailure failure, int expectedStatus)
    {
        var service = new FakeService { ThrowOnChange = new UserRoleManagementException(failure, "Nope.") };

        var set = Assert.IsType<ContentResult>(await Set(service).SetUserRoles(Request(RolesJson), 10));
        var remove = Assert.IsType<ContentResult>(await Remove(service).RemoveUserRoles(Request(), 10));

        Assert.Equal(expectedStatus, set.StatusCode);
        Assert.Equal(expectedStatus, remove.StatusCode);
        using var body = JsonDocument.Parse(set.Content!);
        Assert.Equal("Nope.", body.RootElement.GetProperty("message").GetString());
    }

    [Fact]
    public async Task UnexpectedFailuresBecomeAFriendly500()
    {
        var service = new FakeService
        {
            ThrowOnRead = new InvalidOperationException("database is down"),
            ThrowOnChange = new InvalidOperationException("database is down"),
        };

        Assert.Equal(500, Status(await GetList(service).GetUserRoles(Request())));
        Assert.Equal(500, Status(await GetOptions(service).GetUserRoleOptions(Request())));
        Assert.Equal(500, Status(await Set(service).SetUserRoles(Request(RolesJson), 10)));
        var remove = Assert.IsType<ContentResult>(await Remove(service).RemoveUserRoles(Request(), 10));
        Assert.Equal(500, remove.StatusCode);
        using var body = JsonDocument.Parse(remove.Content!);
        Assert.DoesNotContain("database is down", body.RootElement.GetProperty("message").GetString());
    }

    private static int Status(IActionResult result) => Assert.IsType<ContentResult>(result).StatusCode!.Value;

    private static GetUserRolesFunction GetList(IUserRoleService service) =>
        new(service, NullLogger<GetUserRolesFunction>.Instance);

    private static GetUserRoleOptionsFunction GetOptions(IUserRoleService service) =>
        new(service, NullLogger<GetUserRoleOptionsFunction>.Instance);

    private static SetUserRolesFunction Set(IUserRoleService service) =>
        new(service, NullLogger<SetUserRolesFunction>.Instance);

    private static RemoveUserRolesFunction Remove(IUserRoleService service) =>
        new(service, NullLogger<RemoveUserRolesFunction>.Instance);

    private static HttpRequest Request(string? body = null, string? signedInAs = AdminEmail, string? spoofedHeader = null)
    {
        var context = new DefaultHttpContext();
        if (signedInAs is not null)
            context.User = new ClaimsPrincipal(new ClaimsIdentity(new[] { new Claim("preferred_username", signedInAs) }, "test"));
        if (spoofedHeader is not null)
            context.Request.Headers["X-User-Email"] = spoofedHeader;
        if (body is not null)
            context.Request.Body = new MemoryStream(Encoding.UTF8.GetBytes(body));
        return context.Request;
    }

    private sealed class FakeService : IUserRoleService
    {
        public Exception? ThrowOnChange { get; set; }
        public Exception? ThrowOnRead { get; set; }
        public int? SetPrincipalId { get; private set; }
        public IReadOnlyCollection<int>? SetRoleIds { get; private set; }
        public int? RemovedPrincipalId { get; private set; }

        public Task<bool> IsAdministratorAsync(string email, CancellationToken cancellationToken = default) =>
            Task.FromResult(email == AdminEmail);

        public Task<IReadOnlyList<UserRoleAssignment>> ListAsync(CancellationToken cancellationToken = default)
        {
            if (ThrowOnRead is not null) throw ThrowOnRead;
            return Task.FromResult<IReadOnlyList<UserRoleAssignment>>(new List<UserRoleAssignment>());
        }

        public Task<UserRoleOptions> GetOptionsAsync(CancellationToken cancellationToken = default)
        {
            if (ThrowOnRead is not null) throw ThrowOnRead;
            return Task.FromResult(new UserRoleOptions());
        }

        public Task SetRolesAsync(int principalId, IReadOnlyCollection<int>? roleIds, CancellationToken cancellationToken = default)
        {
            if (ThrowOnChange is not null) throw ThrowOnChange;
            SetPrincipalId = principalId;
            SetRoleIds = roleIds;
            return Task.CompletedTask;
        }

        public Task RemoveAllRolesAsync(int principalId, CancellationToken cancellationToken = default)
        {
            if (ThrowOnChange is not null) throw ThrowOnChange;
            RemovedPrincipalId = principalId;
            return Task.CompletedTask;
        }
    }
}
