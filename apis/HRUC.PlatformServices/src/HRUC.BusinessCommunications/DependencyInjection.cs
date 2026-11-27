using HRUC.BusinessCommunications.Configuration;
using HRUC.BusinessCommunications.DataAccess;
using HRUC.BusinessCommunications.Interfaces;
using HRUC.BusinessCommunications.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace HRUC.BusinessCommunications;

public static class DependencyInjection
{
    public static IServiceCollection AddBusinessCommunications(
        this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<SqlDatabaseOptions>()
            .Bind(configuration.GetSection(SqlDatabaseOptions.SectionName))
            .Validate(options => !string.IsNullOrWhiteSpace(options.ConnectionString),
                "SqlDatabase:ConnectionString is required.")
            .Validate(options => options.CommandTimeoutSeconds > 0,
                "SqlDatabase:CommandTimeoutSeconds must be a positive integer.");

        services.AddOptions<WeeklyFinanceNotificationOptions>()
            .Bind(configuration.GetSection(WeeklyFinanceNotificationOptions.SectionName));
        services.AddOptions<ReturnedRequestReminderOptions>()
            .Bind(configuration.GetSection(ReturnedRequestReminderOptions.SectionName));
        services.AddOptions<SubmittedRequestReminderOptions>()
            .Bind(configuration.GetSection(SubmittedRequestReminderOptions.SectionName))
            .PostConfigure(options =>
            {
                if (string.IsNullOrWhiteSpace(options.LogicAppUrl))
                {
                    options.LogicAppUrl = configuration["Notification:LogicAppUrl"] ?? string.Empty;
                }

                if (string.IsNullOrWhiteSpace(options.PortalBaseUrl))
                {
                    options.PortalBaseUrl = configuration["Notification:PortalBaseUrl"] ?? string.Empty;
                }
            });

        services.AddOptions<WeeklyBudgetHolderSummaryOptions>()
            .Bind(configuration.GetSection(WeeklyBudgetHolderSummaryOptions.SectionName))
            .PostConfigure(options =>
            {
                if (string.IsNullOrWhiteSpace(options.LogicAppUrl))
                {
                    options.LogicAppUrl = configuration["Notification:LogicAppUrl"] ?? string.Empty;
                }
            });

        services.AddScoped<ISqlDbHelper, SqlDbHelper>();
        services.AddScoped<IWeeklyFinanceNotification, WeeklyFinanceNotification>();
        services.AddScoped<IReturnedRequestReminderToRequester, ReturnedRequestReminderToRequester>();
        services.AddScoped<ISubmittedRequestReminderToFinanceReviewers, SubmittedRequestReminderToFinanceReviewers>();
        services.AddScoped<IWeeklyBudgetHolderSummary, WeeklyBudgetHolderSummary>();

        return services;
    }
}
