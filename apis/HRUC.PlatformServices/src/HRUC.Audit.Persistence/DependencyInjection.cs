using HRUC.LoggingAndAudit.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace HRUC.Audit.Persistence;

public static class DependencyInjection
{
    public static IServiceCollection AddAuditPersistence(
        this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("AuditDatabase");
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException("ConnectionStrings:AuditDatabase is required.");
        }

        // The singleton writer owns no DbContext; each operation creates and disposes its own.
        services.AddDbContextFactory<AuditDbContext>(options => options.UseSqlServer(
            connectionString, sql => sql.EnableRetryOnFailure()));
        services.AddSingleton<IAuditEventWriter, EfAuditEventWriter>();
        return services;
    }
}
