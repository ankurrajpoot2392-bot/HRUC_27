using System.Reflection;
using System.Text.Json;
using HRUC.LoggingAndAudit.Interfaces;
using HRUC.LoggingAndAudit.Models;
using HRUC.PlatformServices.Functions.Functions;
using HRUC.PlatformServices.Functions.Functions.Staffing.UserRole;
using HRUC.PlatformServices.Functions.Functions.Staffing.Lookup;
using HRUC.PlatformServices.Functions.Functions.Staffing.Requisition;
using HRUC.PlatformServices.Functions.Functions.Staffing.StaffingRequest;
using HRUC.PlatformServices.Functions.Functions.Staffing.User;
using HRUC.Staffing;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace HRUC.PlatformServices.Tests;

public sealed class UnifiedHostTests
{
    [Fact]
    public void SharedHostPreservesAllFunctionNamesAndHttpContracts()
    {
        var expected = new[]
        {
            "CreateRequisition|post|requisitions|Anonymous",
            "GetLookups|get|lookups|Anonymous",
            "GetRequisitionById|post|requisitions/{id:int}|Anonymous",
            "GetRequisitions|get|requisitions|Anonymous",
            "GetStaffingRequestById|get|staffing-requests/{id:int}|Anonymous",
            "GetStaffingRequests|get|staffing-requests|Anonymous",
            "GetUserDetail|get|users/detail|Anonymous",
            "GetUserRoleOptions|get|user-roles/options|Anonymous",
            "GetUserRoles|get|user-roles|Anonymous",
            "RemoveUserRoles|delete|user-roles/{principalId:int}|Anonymous",
            "SetUserRoles|put|user-roles/{principalId:int}|Anonymous",
            "WritePlatformEvent|post|logging/events|Anonymous",
        };

        var actual = typeof(WritePlatformEventFunction).Assembly.GetTypes()
            .SelectMany(type => type.GetMethods())
            .Where(method => method.GetCustomAttribute<FunctionAttribute>() is not null)
            .Select(method =>
            {
                var function = method.GetCustomAttribute<FunctionAttribute>()!;
                var trigger = Assert.Single(method.GetParameters()
                    .Select(parameter => parameter.GetCustomAttribute<HttpTriggerAttribute>())
                    .OfType<HttpTriggerAttribute>());
                return $"{function.Name}|{string.Join(',', trigger.Methods!)}|{trigger.Route}|{trigger.AuthLevel}";
            });

        Assert.Equal(expected.Order(StringComparer.Ordinal), actual.Order(StringComparer.Ordinal));
    }

    [Theory]
    [InlineData(typeof(WritePlatformEventFunction))]
    [InlineData(typeof(GetLookupsFunction))]
    [InlineData(typeof(GetUserDetailFunction))]
    [InlineData(typeof(GetStaffingRequestsFunction))]
    [InlineData(typeof(GetStaffingRequestByIdFunction))]
    [InlineData(typeof(GetRequisitionsFunction))]
    [InlineData(typeof(GetRequisitionByIdFunction))]
    [InlineData(typeof(CreateRequisitionFunction))]
    [InlineData(typeof(GetUserRolesFunction))]
    [InlineData(typeof(GetUserRoleOptionsFunction))]
    [InlineData(typeof(SetUserRolesFunction))]
    [InlineData(typeof(RemoveUserRolesFunction))]
    public void SharedContainerResolvesEveryFunctionWithBothLibraries(Type functionType)
    {
        using var provider = CreateServiceProvider();
        using var scope = provider.CreateScope();

        Assert.NotNull(ActivatorUtilities.CreateInstance(scope.ServiceProvider, functionType));
    }

    [Fact]
    public async Task UserDetailStillRejectsMissingEmailWithoutCallingTheDatabase()
    {
        using var provider = CreateServiceProvider();
        using var scope = provider.CreateScope();
        var function = ActivatorUtilities.CreateInstance<GetUserDetailFunction>(scope.ServiceProvider);

        var result = Assert.IsType<ContentResult>(
            await function.GetUserDetail(new DefaultHttpContext().Request));

        Assert.Equal(400, result.StatusCode);
        using var body = JsonDocument.Parse(result.Content!);
        Assert.False(body.RootElement.GetProperty("success").GetBoolean());
        Assert.Equal("X-User-Email header is required.",
            body.RootElement.GetProperty("message").GetString());
    }

    [Fact]
    public async Task CreateRequisitionStillRejectsMissingIdentityWithoutSideEffects()
    {
        using var provider = CreateServiceProvider();
        using var scope = provider.CreateScope();
        var function = ActivatorUtilities.CreateInstance<CreateRequisitionFunction>(scope.ServiceProvider);

        var result = Assert.IsType<ContentResult>(
            await function.CreateRequisition(new DefaultHttpContext().Request));

        Assert.Equal(400, result.StatusCode);
        using var body = JsonDocument.Parse(result.Content!);
        Assert.False(body.RootElement.GetProperty("success").GetBoolean());
        Assert.Equal("X-User-Email header is required. Please sign in again.",
            body.RootElement.GetProperty("message").GetString());
    }

    private static ServiceProvider CreateServiceProvider()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                // No test should open a database connection or send an HTTP event.
                ["SqlConnectionString"] = "Server=127.0.0.1;Database=HRUC;Connect Timeout=1;Integrated Security=true",
            })
            .Build();
        var services = new ServiceCollection();
        services.AddSingleton<IConfiguration>(configuration);
        services.AddLogging();
        services.AddStaffingServices();
        services.AddSingleton<ILogAnalyticsWriter, UnexpectedLogAnalyticsWriter>();
        services.AddSingleton<IPlatformEventWriter, UnexpectedPlatformEventWriter>();
        return services.BuildServiceProvider(new ServiceProviderOptions
        {
            ValidateOnBuild = true,
            ValidateScopes = true,
        });
    }

    private sealed class UnexpectedLogAnalyticsWriter : ILogAnalyticsWriter
    {
        public Task WriteAsync(PlatformEvent platformEvent, CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException("These tests must not send Log Analytics events.");
    }

    private sealed class UnexpectedPlatformEventWriter : IPlatformEventWriter
    {
        public Task WriteAsync(PlatformEvent platformEvent, CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException("These tests must not write platform events.");
    }
}
