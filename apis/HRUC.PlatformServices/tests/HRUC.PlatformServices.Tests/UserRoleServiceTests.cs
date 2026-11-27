using HRUC.Staffing.Data.Repositories;
using HRUC.Staffing.Models;
using HRUC.Staffing.Services;
using Xunit;

namespace HRUC.PlatformServices.Tests;

public sealed class UserRoleServiceTests
{
    private static readonly RoleOption Requester = new() { RoleId = 1, RoleCode = "STAFFING_REQUESTER", RoleName = "Requester" };
    private static readonly RoleOption Finance = new() { RoleId = 2, RoleCode = "STAFFING_FINANCE_BUSINESS_PARTNER", RoleName = "Finance Business Partner" };

    private static UserRoleRow Row(int principalId, string email, string name, RoleOption role) => new()
    {
        PrincipalId = principalId,
        PrincipalType = "User",
        Email = email,
        DisplayName = name,
        PrincipalIsActive = true,
        RoleId = role.RoleId,
        RoleCode = role.RoleCode,
        RoleName = role.RoleName,
    };

    private static FakeRepository CreateRepository() => new()
    {
        Rows =
        {
            Row(10, "adam@example.test", "Adam", Requester),
            Row(10, "adam@example.test", "Adam", Finance),
            Row(20, "jane@example.test", "Jane", Requester),
        },
        Options = new UserRoleOptions
        {
            Roles = new[] { Requester, Finance },
            Principals = new[] { new PrincipalOption { PrincipalId = 40, Email = "new@example.test", DisplayName = "New Person", PrincipalType = "User" } },
        },
    };

    [Fact]
    public async Task AdministratorCheckUsesTheRepository()
    {
        var repository = CreateRepository();
        repository.Administrators.Add("admin@example.test");
        var service = new UserRoleService(repository);

        Assert.True(await service.IsAdministratorAsync("admin@example.test"));
        Assert.False(await service.IsAdministratorAsync("someone.else@example.test"));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task AdministratorCheckIsFalseForAnEmptyEmail(string email)
    {
        var repository = CreateRepository();
        repository.Administrators.Add(email);
        var service = new UserRoleService(repository);

        Assert.False(await service.IsAdministratorAsync(email));
    }

    [Fact]
    public async Task ListGroupsRolesPerUser()
    {
        var service = new UserRoleService(CreateRepository());

        var result = await service.ListAsync();

        Assert.Equal(new[] { 10, 20 }, result.Select(x => x.PrincipalId));
        var adam = result.Single(x => x.PrincipalId == 10);
        Assert.Equal("Adam", adam.Name);
        Assert.Equal(new[] { "Requester", "Finance Business Partner" }, adam.Roles.Select(r => r.RoleName));
    }

    [Fact]
    public async Task OptionsComeFromTheRepository()
    {
        var service = new UserRoleService(CreateRepository());

        var options = await service.GetOptionsAsync();

        Assert.Equal(2, options.Roles.Count);
        Assert.Single(options.Principals);
    }

    [Theory]
    [InlineData(null)]
    [InlineData(new int[0])]
    public async Task SetRejectsAnEmptySelection(int[]? roleIds)
    {
        var repository = CreateRepository();
        var service = new UserRoleService(repository);

        var ex = await Assert.ThrowsAsync<UserRoleManagementException>(() => service.SetRolesAsync(10, roleIds));

        Assert.Equal(UserRoleFailure.Validation, ex.Failure);
        Assert.Empty(repository.SetCalls);
    }

    [Fact]
    public async Task SetRejectsRolesThatDoNotExist()
    {
        var repository = CreateRepository();
        var service = new UserRoleService(repository);

        var ex = await Assert.ThrowsAsync<UserRoleManagementException>(() => service.SetRolesAsync(10, new[] { 1, 999 }));

        Assert.Equal(UserRoleFailure.Validation, ex.Failure);
        Assert.Empty(repository.SetCalls);
    }

    [Fact]
    public async Task SetSavesDistinctRoleIds()
    {
        var repository = CreateRepository();
        var service = new UserRoleService(repository);

        await service.SetRolesAsync(10, new[] { 1, 2, 2 });

        var call = Assert.Single(repository.SetCalls);
        Assert.Equal(10, call.PrincipalId);
        Assert.Equal(new[] { 1, 2 }, call.RoleIds.OrderBy(x => x));
    }

    [Fact]
    public async Task SetCanAssignRolesToAUserWhoHasNone()
    {
        var repository = CreateRepository();
        var service = new UserRoleService(repository);

        await service.SetRolesAsync(40, new[] { 1 });

        Assert.Single(repository.SetCalls);
    }

    [Fact]
    public async Task RemoveAllRemovesTheUsersRoles()
    {
        var repository = CreateRepository();
        var service = new UserRoleService(repository);

        await service.RemoveAllRolesAsync(10);

        Assert.Equal(new[] { 10 }, repository.RemoveCalls);
    }

    private sealed class FakeRepository : IUserRoleRepository
    {
        public List<UserRoleRow> Rows { get; } = new();
        public UserRoleOptions Options { get; set; } = new();
        public List<(int PrincipalId, IReadOnlyCollection<int> RoleIds)> SetCalls { get; } = new();
        public List<int> RemoveCalls { get; } = new();
        public HashSet<string> Administrators { get; } = new();

        public Task<bool> IsAdministratorAsync(string email, CancellationToken cancellationToken = default) =>
            Task.FromResult(Administrators.Contains(email));

        public Task<IReadOnlyList<UserRoleRow>> ListAsync(CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<UserRoleRow>>(Rows.ToList());

        public Task<UserRoleOptions> GetOptionsAsync(CancellationToken cancellationToken = default) =>
            Task.FromResult(Options);

        public Task SetRolesAsync(int principalId, IReadOnlyCollection<int> roleIds, CancellationToken cancellationToken = default)
        {
            SetCalls.Add((principalId, roleIds));
            return Task.CompletedTask;
        }

        public Task<int> RemoveAllRolesAsync(int principalId, CancellationToken cancellationToken = default)
        {
            RemoveCalls.Add(principalId);
            return Task.FromResult(1);
        }
    }
}
