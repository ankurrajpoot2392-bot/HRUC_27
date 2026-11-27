using System.Text.Json;

namespace HRUC.LoggingAndAudit.Models;

public sealed class AuditDetails
{
    public string UseCaseCode { get; set; } = string.Empty;
    public string? ApplicationCode { get; set; }
    public string? Action { get; set; }
    public string? PreviousStatus { get; set; }
    public string? NewStatus { get; set; }
    public string? ActorEmail { get; set; }
    public string? ActorDisplayName { get; set; }
    public string? ActorType { get; set; }
    public string? ActorRole { get; set; }
    public string? ActionSource { get; set; }
    public string? Channel { get; set; }
    public string? NotificationId { get; set; }
    public string? NotificationType { get; set; }
    public JsonElement? Changes { get; set; }
    public string? ErrorCode { get; set; }
    public string? ErrorMessage { get; set; }
    public string? RequestId { get; set; }
}
