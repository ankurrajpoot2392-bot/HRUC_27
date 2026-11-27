namespace HRUC.LoggingAndAudit.Models;

public sealed class PlatformEvent
{
    public DateTime TimeGenerated { get; set; } = DateTime.UtcNow;

    public string EventId { get; set; } = Guid.NewGuid().ToString();

    public string? ParentEventId { get; set; }

    public string SchemaVersion { get; set; } = "1.0";

    public string ApplicationName { get; set; } = string.Empty;

    public string ServiceName { get; set; } = string.Empty;

    public string Component { get; set; } = string.Empty;

    public Environment Environment { get; set; }

    public EventType EventType { get; set; }

    public EventCategory EventCategory { get; set; }

    public Severity Severity { get; set; }

    public string? CorrelationId { get; set; }

    public string? TraceId { get; set; }

    public string OperationName { get; set; } = string.Empty;

    public string Outcome { get; set; } = string.Empty;

    public int? StatusCode { get; set; }

    public long? DurationMs { get; set; }

    public string? ActorId { get; set; }

    public string? SubjectType { get; set; }

    public string? SubjectId { get; set; }

    public string? SourceSystem { get; set; }

    public string? TargetSystem { get; set; }

    public string Message { get; set; } = string.Empty;

    public Dictionary<string, object>? Properties { get; set; }

    public Dictionary<string, object>? Extensions { get; set; }

    public List<string>? Tags { get; set; }

    public bool IsAudit { get; set; }

    // Additional SQL audit fields; excluded from the existing LAW payload.
    public AuditDetails? Audit { get; set; }
}
