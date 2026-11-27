using HRUC.LoggingAndAudit.Interfaces;
using HRUC.LoggingAndAudit.Models;

namespace HRUC.LoggingAndAudit.Services;

public sealed class PlatformEventWriter(
    ILogAnalyticsWriter logAnalyticsWriter,
    IAuditEventWriter auditEventWriter) : IPlatformEventWriter
{
    public async Task WriteAsync(PlatformEvent platformEvent, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(platformEvent);
        cancellationToken.ThrowIfCancellationRequested();

        if (string.IsNullOrWhiteSpace(platformEvent.EventId))
        {
            platformEvent.EventId = Guid.NewGuid().ToString();
        }

        if (platformEvent.TimeGenerated == default)
        {
            platformEvent.TimeGenerated = DateTime.UtcNow;
        }

        // Validate audit data before writing to either destination.
        var auditEvent = platformEvent.IsAudit ? AuditEventMapper.Map(platformEvent) : null;

        if (auditEvent is null)
        {
            await logAnalyticsWriter.WriteAsync(platformEvent, cancellationToken);
            return;
        }

        // Independent destinations: both are attempted and both must succeed.
        await Task.WhenAll(
            WriteLogAsync(platformEvent, cancellationToken),
            WriteAuditAsync(auditEvent, cancellationToken));
    }

    // Async wrappers ensure a synchronous exception from one writer does not prevent the other attempt.
    private async Task WriteLogAsync(PlatformEvent platformEvent, CancellationToken cancellationToken) =>
        await logAnalyticsWriter.WriteAsync(platformEvent, cancellationToken);

    private async Task WriteAuditAsync(AuditEvent auditEvent, CancellationToken cancellationToken) =>
        await auditEventWriter.WriteAsync(auditEvent, cancellationToken);
}
