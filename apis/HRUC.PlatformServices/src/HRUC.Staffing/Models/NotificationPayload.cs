using System.Text.Json.Serialization;

namespace HRUC.Staffing.Models;

public sealed class NotificationAttachment
{
    [JsonPropertyName("fileName")]
    public string FileName { get; init; } = string.Empty;

    [JsonPropertyName("url")]
    public string Url { get; init; } = string.Empty;
}

public sealed class NotificationTemplate
{
    [JsonPropertyName("to")]
    public string To { get; init; } = string.Empty;
}

public sealed class NotificationPayload
{
    [JsonPropertyName("requestId")]
    public string RequestId { get; init; } = string.Empty;

    [JsonPropertyName("college")]
    public string College { get; init; } = string.Empty;

    [JsonPropertyName("department")]
    public string Department { get; init; } = string.Empty;

    [JsonPropertyName("requesterName")]
    public string RequesterName { get; init; } = string.Empty;

    [JsonPropertyName("to")]
    public string[] To { get; init; } = [];

    [JsonPropertyName("cc")]
    public string[] Cc { get; init; } = [];

    [JsonPropertyName("approvalLink")]
    public string ApprovalLink { get; init; } = string.Empty;

    [JsonPropertyName("rejectionLink")]
    public string RejectionLink { get; init; } = string.Empty;

    [JsonPropertyName("descriptionLink")]
    public string DescriptionLink { get; init; } = string.Empty;

    [JsonPropertyName("template")]
    public NotificationTemplate Template { get; init; } = new();
}

public sealed class DecisionNotificationPayload
{
    [JsonPropertyName("requestId")]
    public string RequestId { get; init; } = string.Empty;

    [JsonPropertyName("requesterName")]
    public string RequesterName { get; init; } = string.Empty;

    [JsonPropertyName("college")]
    public string College { get; init; } = string.Empty;

    [JsonPropertyName("to")]
    public string[] To { get; init; } = [];

    [JsonPropertyName("cc")]
    public string[] Cc { get; init; } = [];

    [JsonPropertyName("descriptionLink")]
    public string DescriptionLink { get; init; } = string.Empty;

    [JsonPropertyName("approvedFromDate")]
    public string? ApprovedFromDate { get; init; }

    [JsonPropertyName("approvedToDate")]
    public string? ApprovedToDate { get; init; }

    [JsonPropertyName("returnReason")]
    public string? ReturnReason { get; init; }

    [JsonPropertyName("rejectionReason")]
    public string? RejectionReason { get; init; }

    [JsonPropertyName("hrucCode")]
    public string? HrucCode { get; init; }

    [JsonPropertyName("attachments")]
    public NotificationAttachment[] Attachments { get; init; } = [];

    [JsonPropertyName("template")]
    public NotificationTemplate Template { get; init; } = new();
}
