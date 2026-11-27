using HRUC.LoggingAndAudit.Models;

namespace HRUC.LoggingAndAudit.Interfaces;

public interface IAuditEventWriter
{
    Task WriteAsync(AuditEvent auditEvent, CancellationToken cancellationToken = default);
}
