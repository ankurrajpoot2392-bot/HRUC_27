using HRUC.Staffing.Models;

namespace HRUC.Staffing.Services;

public interface IEventLogService
{
    Task LogEventAsync(EventLogPayload payload, CancellationToken ct = default);
}
