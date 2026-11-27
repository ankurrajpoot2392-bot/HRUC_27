using HRUC.LoggingAndAudit.Models;

namespace HRUC.LoggingAndAudit.Interfaces;

public interface IPlatformEventWriter
{
    Task WriteAsync(PlatformEvent platformEvent, CancellationToken cancellationToken = default);
}
