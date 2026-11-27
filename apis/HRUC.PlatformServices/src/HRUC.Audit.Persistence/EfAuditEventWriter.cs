using HRUC.LoggingAndAudit.Interfaces;
using HRUC.LoggingAndAudit.Models;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace HRUC.Audit.Persistence;

public sealed class EfAuditEventWriter(
    IDbContextFactory<AuditDbContext> contextFactory,
    ILogger<EfAuditEventWriter> logger) : IAuditEventWriter
{
    public async Task WriteAsync(AuditEvent auditEvent, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(auditEvent);
        await using var context = await contextFactory.CreateDbContextAsync(cancellationToken);

        // A repeated EventId acknowledges the original immutable row without updating it.
        if (await context.AuditEvents.AnyAsync(entity => entity.EventId == auditEvent.EventId, cancellationToken))
        {
            logger.LogInformation("Audit event {EventId} already exists.", auditEvent.EventId);
            return;
        }

        context.AuditEvents.Add(auditEvent);

        try
        {
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (
            exception.InnerException is SqlException { Number: 2601 or 2627 })
        {
            // Handle concurrent submissions and retry after an uncertain SQL commit.
            // Do not swallow a constraint violation unless this EventId really exists.
            context.ChangeTracker.Clear();
            if (!await context.AuditEvents.AnyAsync(
                    entity => entity.EventId == auditEvent.EventId, cancellationToken))
            {
                throw;
            }
        }

        logger.LogInformation("Audit event {EventId} persisted to SQL.", auditEvent.EventId);
    }
}
