
using System.Text.Json.Serialization;

namespace HRUC.BusinessCommunications.Models;

public sealed class LogicAppNotificationRequest
{
    [JsonPropertyName("templateKey")]
    public string TemplateKey { get; set; } = string.Empty;

    [JsonPropertyName("to")]
    public List<string> To { get; set; } = [];

    [JsonPropertyName("cc")]
    public List<string> Cc { get; set; } = [];

    [JsonPropertyName("attachments")]
    public List<LogicAppAttachment> Attachments { get; set; } = [];

    [JsonPropertyName("templateData")]
    public LogicAppTemplateData TemplateData { get; set; } = new();
}

public sealed class LogicAppAttachment
{
    [JsonPropertyName("fileName")]
    public required string FileName { get; set; }

    [JsonPropertyName("url")]
    public required string Url { get; set; }

    [JsonPropertyName("contentType")]
    public string ContentType { get; set; } = string.Empty;

    [JsonPropertyName("contentBase64")]
    public string ContentBase64 { get; set; } = string.Empty;
}

public sealed class LogicAppTemplateData
{
    [JsonPropertyName("requestId")]
    public string? RequestId { get; set; }

    [JsonPropertyName("college")]
    public string? College { get; set; }

    [JsonPropertyName("department")]
    public string? Department { get; set; }

    [JsonPropertyName("requesterName")]
    public string? RequesterName { get; set; }

    [JsonPropertyName("hrucCode")]
    public string? HrucCode { get; set; }

    [JsonPropertyName("externalRate")]
    public string? ExternalRate { get; set; }

    [JsonPropertyName("rateUnit")]
    public string? RateUnit { get; set; }

    [JsonPropertyName("approvedFromDate")]
    public string? ApprovedFromDate { get; set; }

    [JsonPropertyName("approvedToDate")]
    public string? ApprovedToDate { get; set; }

    [JsonPropertyName("returnReason")]
    public string? ReturnReason { get; set; }

    [JsonPropertyName("rejectionReason")]
    public string? RejectionReason { get; set; }

    [JsonPropertyName("descriptionLink")]
    public string? DescriptionLink { get; set; }

    [JsonPropertyName("reportDate")]
    public string? ReportDate { get; set; }
    [JsonPropertyName("startDate")]
    public string? StartDate { get; set; }
    [JsonPropertyName("endDate")]
    public string? EndDate { get; set; }

}
