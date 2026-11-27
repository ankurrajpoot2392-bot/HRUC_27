using HRUC.Staffing.Data;
using HRUC.Staffing.Data.Repositories;
using HRUC.Staffing.Services;
using Microsoft.Extensions.DependencyInjection;

namespace HRUC.Staffing;

public static class DependencyInjection
{
    public static IServiceCollection AddStaffingServices(this IServiceCollection services)
    {
        services.AddHttpClient("LogicApp", client =>
            client.Timeout = TimeSpan.FromSeconds(30));
        services.AddHttpClient("EventLog", client =>
            client.Timeout = TimeSpan.FromSeconds(10));

        services.AddSingleton<IDbConnectionFactory, DbConnectionFactory>();

        services.AddScoped<IStaffingRequestRepository, StaffingRequestRepository>();
        services.AddScoped<IUserDetailRepository, UserDetailRepository>();
        services.AddScoped<IRequisitionRepository, RequisitionRepository>();
        services.AddScoped<ILookupRepository, LookupRepository>();
        services.AddScoped<IInAppNotificationRepository, InAppNotificationRepository>();
        services.AddScoped<IFinanceDecisionRepository, FinanceDecisionRepository>();
        services.AddScoped<IUserRoleRepository, UserRoleRepository>();

        services.AddScoped<INotificationService, NotificationService>();
        services.AddScoped<IInAppNotificationService, InAppNotificationService>();
        services.AddScoped<IEventLogService, EventLogService>();
        services.AddScoped<IStaffingRequestService, StaffingRequestService>();
        services.AddScoped<IUserDetailService, UserDetailService>();
        services.AddScoped<IRequisitionService, RequisitionService>();
        services.AddScoped<ILookupService, LookupService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IFinanceDecisionService, FinanceDecisionService>();
        services.AddScoped<IUserRoleService, UserRoleService>();

        return services;
    }
}
