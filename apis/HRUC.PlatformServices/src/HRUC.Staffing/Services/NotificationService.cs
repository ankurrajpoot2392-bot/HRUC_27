using System.Net.Http.Json;
using System.Text.Json;
using HRUC.Staffing.Models;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HRUC.Staffing.Services;

public sealed class NotificationService : INotificationService
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<NotificationService> _logger;

    public NotificationService(
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        ILogger<NotificationService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task SendSubmissionNotificationAsync(RequisitionSubmittedEvent evt, List<UserDetail> approvers, string requestors, CancellationToken ct = default)
    {
        var logicAppUrl = _configuration["Notification:LogicAppUrl"];
        if (string.IsNullOrWhiteSpace(logicAppUrl))
        {
            _logger.LogWarning(
                "Notification:LogicAppUrl is not configured. Skipping notification for {RequestId}.",
                evt.RequestId);
            return;
        }

        var college     = !string.IsNullOrWhiteSpace(evt.College)
            ? evt.College
            : (_configuration["Notification:College"] ?? string.Empty);
        var portalBase  = (_configuration["Notification:PortalBaseUrl"] ?? string.Empty).TrimEnd('/');
        var requestPath = $"{portalBase}/temporary-staffing/requests/{evt.RequestId}";
        var cc          = requestors.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        var requestorPayload = new NotificationPayload
        {
            RequestId       = evt.RequestNumber,
            College         = college,
            Department      = evt.DepartmentName,
            RequesterName   = evt.RequesterName,
            To              = cc,
            Cc              = [],
            ApprovalLink    = requestPath,
            RejectionLink   = requestPath,
            DescriptionLink = requestPath,
            Template        = new NotificationTemplate { To = "STAFFING_REQUEST_SUBMITTED" },
        };

        var approverPayload = new NotificationPayload
        {
            RequestId       = evt.RequestNumber,
            College         = college,
            Department      = evt.DepartmentName,
            RequesterName   = evt.RequesterName,
            To              = approvers.Select(a => a.UserEmail).ToArray(),
            Cc              = [],
            ApprovalLink    = requestPath,
            RejectionLink   = requestPath,
            DescriptionLink = requestPath,
            Template        = new NotificationTemplate { To = "STAFFING_FINANCE_REVIEW" },
        };

        try
        {
            // Notify requestor
            _logger.LogInformation(
                "Sending requestor submission notification for {RequestId}. Payload:{NewLine}{PayloadJson}",
                evt.RequestId, Environment.NewLine, JsonSerializer.Serialize(requestorPayload, new JsonSerializerOptions { WriteIndented = true }));

            var requestorClient = _httpClientFactory.CreateClient("LogicApp");
            using var requestorContent = JsonContent.Create(requestorPayload);
            await requestorContent.LoadIntoBufferAsync(ct);
            using var requestorResponse = await requestorClient.PostAsync(logicAppUrl, requestorContent, ct);

            if (requestorResponse.IsSuccessStatusCode)
            {
                _logger.LogInformation(
                    "Requestor submission notification accepted for {RequestId}. HTTP {StatusCode}.",
                    evt.RequestId, (int)requestorResponse.StatusCode);
            }
            else
            {
                var body = await requestorResponse.Content.ReadAsStringAsync(ct);
                _logger.LogWarning(
                    "Requestor submission notification for {RequestId} returned HTTP {StatusCode}: {Body}.",
                    evt.RequestId, (int)requestorResponse.StatusCode, body);
            }

            // Notify approvers
            if (approvers.Count == 0)
            {
                _logger.LogWarning("No approvers found. Skipping approver notification for {RequestId}.", evt.RequestId);
                return;
            }

            _logger.LogInformation(
                "Sending approver submission notification for {RequestId} to {ApproverCount} approver(s). Payload:{NewLine}{PayloadJson}",
                evt.RequestId, approvers.Count, Environment.NewLine, JsonSerializer.Serialize(approverPayload, new JsonSerializerOptions { WriteIndented = true }));

            var approverClient = _httpClientFactory.CreateClient("LogicApp");
            using var approverContent = JsonContent.Create(approverPayload);
            await approverContent.LoadIntoBufferAsync(ct);
            using var approverResponse = await approverClient.PostAsync(logicAppUrl, approverContent, ct);

            if (approverResponse.IsSuccessStatusCode)
            {
                _logger.LogInformation(
                    "Approver submission notification accepted for {RequestId}. HTTP {StatusCode}.",
                    evt.RequestId, (int)approverResponse.StatusCode);
            }
            else
            {
                var body = await approverResponse.Content.ReadAsStringAsync(ct);
                _logger.LogWarning(
                    "Approver submission notification for {RequestId} returned HTTP {StatusCode}: {Body}.",
                    evt.RequestId, (int)approverResponse.StatusCode, body);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send submission notification for {RequestId}.", evt.RequestId);
        }
    }

    public async Task SendDecisionNotificationAsync(RequisitionDecisionEvent evt, CancellationToken ct = default)
    {
        var logicAppUrl = _configuration["Notification:LogicAppUrl"];
        if (string.IsNullOrWhiteSpace(logicAppUrl))
        {
            _logger.LogWarning(
                "Notification:LogicAppUrl is not configured. Skipping decision notification for {RequestId}.",
                evt.RequestId);
            return;
        }

        if (string.IsNullOrWhiteSpace(evt.RequesterEmail))
        {
            _logger.LogWarning(
                "Requester email is missing for request {RequestId}. Skipping decision notification.",
                evt.RequestId);
            return;
        }

        var templateKey = evt.DecisionCode.ToUpperInvariant() switch
        {
            "APPROVE"       => "STAFFING_APPROVED",
            "RETURN"        => "STAFFING_RETURNED",
            "REJECT"        => "STAFFING_REJECTED",
            "OUT_OF_BUDGET" => "STAFFING_OUT_OF_BUDGET",
            _               => string.Empty,
        };

        if (string.IsNullOrEmpty(templateKey))
        {
            _logger.LogWarning(
                "Unrecognised decision code '{Code}' for request {RequestId}. Skipping decision notification.",
                evt.DecisionCode, evt.RequestId);
            return;
        }

        var college    = !string.IsNullOrWhiteSpace(evt.College)
            ? evt.College
            : (_configuration["Notification:College"] ?? string.Empty);
        var portalBase = (_configuration["Notification:PortalBaseUrl"] ?? string.Empty).TrimEnd('/');

        var payload = new DecisionNotificationPayload
        {
            RequestId       = evt.RequestNumber,
            RequesterName   = evt.RequesterName,
            College         = college,
            To              = [evt.RequesterEmail],
            Cc              = [],
            DescriptionLink = $"{portalBase}/temporary-staffing/requests/{evt.RequestId}",
            ApprovedFromDate = evt.ApprovedFromDate?.ToString("dd MMM yyyy"),
            ApprovedToDate   = evt.ApprovedToDate?.ToString("dd MMM yyyy"),
            ReturnReason     = evt.DecisionCode.Equals("RETURN",  StringComparison.OrdinalIgnoreCase) ? evt.DecisionReason : null,
            RejectionReason  = evt.DecisionCode.Equals("REJECT",  StringComparison.OrdinalIgnoreCase) ? evt.DecisionReason : null,
            HrucCode    = evt.HRUCCodes ?? evt.HRUCCode,
            Attachments = [..evt.Attachments],
            Template    = new NotificationTemplate { To = templateKey },
        };

        var payloadJson = JsonSerializer.Serialize(payload, new JsonSerializerOptions { WriteIndented = true });
        _logger.LogInformation(
            "Sending decision notification ({Decision}) for {RequestId} to {To}. Payload:{NewLine}{PayloadJson}",
            evt.DecisionCode, evt.RequestId, evt.RequesterEmail, Environment.NewLine, payloadJson);

        try
        {
            var client = _httpClientFactory.CreateClient("LogicApp");
            using var content = JsonContent.Create(payload);
            await content.LoadIntoBufferAsync(ct);

            using var response = await client.PostAsync(logicAppUrl, content, ct);

            if (response.IsSuccessStatusCode)
            {
                _logger.LogInformation(
                    "Decision notification ({Decision}) accepted for {RequestId}. HTTP {StatusCode}.",
                    evt.DecisionCode, evt.RequestId, (int)response.StatusCode);
            }
            else
            {
                var body = await response.Content.ReadAsStringAsync(ct);
                _logger.LogWarning(
                    "Decision notification ({Decision}) for {RequestId} returned HTTP {StatusCode}: {Body}.",
                    evt.DecisionCode, evt.RequestId, (int)response.StatusCode, body);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send decision notification for {RequestId}.", evt.RequestId);
        }
    }
}
