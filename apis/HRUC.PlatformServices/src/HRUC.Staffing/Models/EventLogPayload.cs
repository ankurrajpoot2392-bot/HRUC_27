namespace HRUC.Staffing.Models;

public sealed class EventLogPayload
{
    public string ApplicationName { get; init; } = string.Empty;
    public string ServiceName     { get; init; } = string.Empty;
    public string Component       { get; init; } = string.Empty;
    public string Environment     { get; init; } = string.Empty;

    public string EventType     { get; init; } = string.Empty;
    public string EventCategory { get; init; } = string.Empty;
    public string Severity      { get; init; } = string.Empty;

    public string CorrelationId { get; init; } = string.Empty;
    public string TraceId       { get; init; } = string.Empty;

    public string OperationName { get; init; } = string.Empty;
    public string Outcome       { get; init; } = string.Empty;
    public int    StatusCode    { get; init; }
    public long   DurationMs    { get; init; }

    public string ActorId { get; init; } = string.Empty;

    public string SubjectType { get; init; } = string.Empty;
    public string SubjectId   { get; init; } = string.Empty;

    public string SourceSystem { get; init; } = string.Empty;
    public string TargetSystem { get; init; } = string.Empty;

    public string Message { get; init; } = string.Empty;

    public Dictionary<string, object?> Properties { get; init; } = new();
    public Dictionary<string, object?> Extensions { get; init; } = new();
    public List<string>                Tags       { get; init; } = new();

    public bool IsAudit { get; init; }
}
