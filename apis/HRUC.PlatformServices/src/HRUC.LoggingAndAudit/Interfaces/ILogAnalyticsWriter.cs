using HRUC.LoggingAndAudit.Models;

namespace HRUC.LoggingAndAudit.Interfaces;

public interface ILogAnalyticsWriter
{
    Task WriteAsync(
        PlatformEvent platformEvent,
        CancellationToken cancellationToken = default);
}