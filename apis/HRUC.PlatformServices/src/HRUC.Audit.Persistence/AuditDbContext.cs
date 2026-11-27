using HRUC.Audit.Persistence.Configuration;
using HRUC.LoggingAndAudit.Models;
using Microsoft.EntityFrameworkCore;

namespace HRUC.Audit.Persistence;

public sealed class AuditDbContext(DbContextOptions<AuditDbContext> options) : DbContext(options)
{
    public DbSet<AuditEvent> AuditEvents => Set<AuditEvent>();

    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.ApplyConfiguration(new AuditEventConfiguration());
}
