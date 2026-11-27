using System.ComponentModel.DataAnnotations;

namespace HRUC.LoggingAndAudit.Models;

public sealed class AuditEvent
{
    public long AuditEventId { get; set; }
    public Guid EventId { get; set; }
    public Guid? CorrelationId { get; set; }
    public Guid? ParentEventId { get; set; }
    [Required, MaxLength(100)] public string UseCaseCode { get; set; } = string.Empty;
    [Required, MaxLength(100)] public string ApplicationCode { get; set; } = string.Empty;
    [Required, MaxLength(150)] public string ServiceName { get; set; } = string.Empty;
    [MaxLength(150)] public string? Component { get; set; }
    [Required, MaxLength(150)] public string EventType { get; set; } = string.Empty;
    [Required, MaxLength(100)] public string Action { get; set; } = string.Empty;
    [MaxLength(1000)] public string? Description { get; set; }
    [MaxLength(100)] public string? EntityType { get; set; }
    [MaxLength(200)] public string? EntityId { get; set; }
    [MaxLength(100)] public string? PreviousStatus { get; set; }
    [MaxLength(100)] public string? NewStatus { get; set; }
    [MaxLength(100)] public string? ActorObjectId { get; set; }
    [MaxLength(320)] public string? ActorEmail { get; set; }
    [MaxLength(250)] public string? ActorDisplayName { get; set; }
    [MaxLength(50)] public string? ActorType { get; set; }
    [MaxLength(100)] public string? ActorRole { get; set; }
    [MaxLength(100)] public string? ActionSource { get; set; }
    [MaxLength(50)] public string? Channel { get; set; }
    [Required, MaxLength(50)] public string Outcome { get; set; } = string.Empty;
    public int? HttpStatusCode { get; set; }
    [MaxLength(200)] public string? NotificationId { get; set; }
    [MaxLength(100)] public string? NotificationType { get; set; }
    [MaxLength(100)] public string? SourceSystem { get; set; }
    [MaxLength(100)] public string? TargetSystem { get; set; }
    public string? PropertiesJson { get; set; }
    public string? ChangesJson { get; set; }
    [MaxLength(100)] public string? ErrorCode { get; set; }
    [MaxLength(2000)] public string? ErrorMessage { get; set; }
    [MaxLength(100)] public string? TraceId { get; set; }
    [MaxLength(100)] public string? RequestId { get; set; }
    public DateTime OccurredUtc { get; set; }
    public DateTime CreatedUtc { get; set; }
}
