using HRUC.BusinessCommunications;
using HRUC.BusinessCommunications.Configuration;
using HRUC.BusinessCommunications.Interfaces;
using HRUC.LoggingAndAudit.Interfaces;
using HRUC.LoggingAndAudit.Models;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Xunit;

namespace HRUC.PlatformServices.Tests;

public sealed class BusinessCommunicationsOptionsTests
{
    [Fact]
    public async Task DisabledTimerSkipsInvocationContextAndNotificationWork()
    {
        using var provider = CreateProvider(new()
        {
            ["SqlDatabase:ConnectionString"] = "Server=127.0.0.1;Database=HRUC;Integrated Security=true",
            ["BusinessCommunications:WeeklyFinanceNotification:Enabled"] = "false",
        });
        using var scope = provider.CreateScope();
        var function = ActivatorUtilities.CreateInstance<
            HRUC.PlatformServices.Functions.Notifications>(scope.ServiceProvider);

        // A disabled invocation must return before accessing timer/context metadata
        // or calling the notification service and its external dependencies.
        await function.WeeklyFinanceNotification(null!, null!);
    }

    [Fact]
    public async Task RegisteredServicesBindSettingsAndSkipDisabledNotificationWithoutSideEffects()
    {
        using var provider = CreateProvider(new()
        {
            ["SqlDatabase:ConnectionString"] = "Server=127.0.0.1;Database=HRUC;Integrated Security=true",
            ["SqlDatabase:CommandTimeoutSeconds"] = "120",
            ["BusinessCommunications:WeeklyFinanceNotification:Enabled"] = "false",
            ["BusinessCommunications:WeeklyFinanceNotification:TemplateName"] = "FinanceTest",
            ["BusinessCommunications:WeeklyFinanceNotification:LogicAppUrl"] = "https://example.invalid/notify",
            ["BusinessCommunications:WeeklyFinanceNotification:ToRecipients"] = "finance@example.invalid",
        });
        using var scope = provider.CreateScope();

        var sql = scope.ServiceProvider.GetRequiredService<IOptions<SqlDatabaseOptions>>().Value;
        var notification = scope.ServiceProvider
            .GetRequiredService<IOptions<WeeklyFinanceNotificationOptions>>().Value;

        Assert.Equal(120, sql.CommandTimeoutSeconds);
        Assert.Equal("FinanceTest", notification.TemplateName);
        Assert.Equal("https://example.invalid/notify", notification.LogicAppUrl);
        Assert.Equal("finance@example.invalid", notification.ToRecipients);
        Assert.NotNull(scope.ServiceProvider.GetRequiredService<ISqlDbHelper>());
        Assert.False(await scope.ServiceProvider.GetRequiredService<IWeeklyFinanceNotification>()
            .SendWeeklyEmailNotification());
    }

    [Theory]
    [InlineData("", "https://shared.example.invalid")]
    [InlineData("https://staffing.example.invalid", "https://staffing.example.invalid")]
    public async Task SubmittedReminderBindsSharedAndSpecificSettingsAndSkipsWhenDisabled(
        string configuredPortalBaseUrl, string expectedPortalBaseUrl)
    {
        using var provider = CreateProvider(new()
        {
            ["SqlDatabase:ConnectionString"] = "Server=127.0.0.1;Database=HRUC;Integrated Security=true",
            ["Notification:LogicAppUrl"] = "https://example.invalid/notify",
            ["Notification:PortalBaseUrl"] = "https://shared.example.invalid",
            ["BusinessCommunications:SubmittedRequestReminder:LogicAppUrl"] = "",
            ["BusinessCommunications:SubmittedRequestReminder:PortalBaseUrl"] = configuredPortalBaseUrl,
            ["BusinessCommunications:SubmittedRequestReminder:Role"] = "TEST_REVIEWER",
            ["BusinessCommunications:SubmittedRequestReminder:Enabled"] = "false",
        });
        using var scope = provider.CreateScope();

        var options = scope.ServiceProvider
            .GetRequiredService<IOptions<SubmittedRequestReminderOptions>>().Value;
        Assert.Equal("https://example.invalid/notify", options.LogicAppUrl);
        Assert.Equal(expectedPortalBaseUrl, options.PortalBaseUrl);
        Assert.Equal("TEST_REVIEWER", options.Role);

        var function = ActivatorUtilities.CreateInstance<
            HRUC.PlatformServices.Functions.Notifications>(scope.ServiceProvider);
        await function.SendSubmittedRequestReminderToFinanceReviewers(null!, CancellationToken.None);
    }

    [Fact]
    public void OmittedSqlTimeoutDefaultsToSixtySeconds()
    {
        using var provider = CreateProvider(new()
        {
            ["SqlDatabase:ConnectionString"] = "Server=127.0.0.1;Database=HRUC;Integrated Security=true",
        });

        Assert.Equal(60, provider.GetRequiredService<IOptions<SqlDatabaseOptions>>()
            .Value.CommandTimeoutSeconds);
    }

    [Theory]
    [InlineData(null, "60", "SqlDatabase:ConnectionString")]
    [InlineData(" ", "60", "SqlDatabase:ConnectionString")]
    [InlineData("Server=127.0.0.1", "0", "SqlDatabase:CommandTimeoutSeconds")]
    [InlineData("Server=127.0.0.1", "-1", "SqlDatabase:CommandTimeoutSeconds")]
    public void InvalidSqlSettingsFailBeforeOpeningAConnection(
        string? connectionString, string timeout, string expectedKey)
    {
        using var provider = CreateProvider(new()
        {
            ["SqlDatabase:ConnectionString"] = connectionString,
            ["SqlDatabase:CommandTimeoutSeconds"] = timeout,
        });
        using var scope = provider.CreateScope();

        var exception = Assert.Throws<OptionsValidationException>(() =>
            scope.ServiceProvider.GetRequiredService<ISqlDbHelper>());

        Assert.Contains(expectedKey, exception.Message);
    }

    private static ServiceProvider CreateProvider(Dictionary<string, string?> settings)
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(settings).Build();
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddSingleton<IPlatformEventWriter, UnexpectedPlatformEventWriter>();
        services.AddSingleton<IApiHelper, UnexpectedApiHelper>();
        services.AddBusinessCommunications(configuration);
        return services.BuildServiceProvider(new ServiceProviderOptions
        {
            ValidateOnBuild = true,
            ValidateScopes = true,
        });
    }

    private sealed class UnexpectedPlatformEventWriter : IPlatformEventWriter
    {
        public Task WriteAsync(PlatformEvent platformEvent, CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException("These tests must not write platform events.");
    }

    private sealed class UnexpectedApiHelper : IApiHelper
    {
        public Task<ApiPostResult> PostJsonAsync<T>(
            string url, T payload, CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException("These tests must not send notifications.");
    }
}
