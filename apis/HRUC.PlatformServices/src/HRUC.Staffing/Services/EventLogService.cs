using System.Net.Http.Json;
using System.Text.Json;
using HRUC.Staffing.Models;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HRUC.Staffing.Services;

public sealed class EventLogService : IEventLogService
{
    private static readonly JsonSerializerOptions _jsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration     _configuration;
    private readonly ILogger<EventLogService> _logger;

    public EventLogService(
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        ILogger<EventLogService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _configuration     = configuration;
        _logger            = logger;
    }

    public async Task LogEventAsync(EventLogPayload payload, CancellationToken ct = default)
    {
        var url = _configuration["EventLog:Url"];
        if (string.IsNullOrWhiteSpace(url))
        {
            _logger.LogWarning(
                "EventLog:Url is not configured — skipping event log for {EventType} {SubjectId}.",
                payload.EventType, payload.SubjectId);
            return;
        }

        try
        {
            var payloadJson = JsonSerializer.Serialize(payload, new JsonSerializerOptions { WriteIndented = true });
            var client = _httpClientFactory.CreateClient("EventLog");
            using var response = await client.PostAsJsonAsync(url, payload, _jsonOptions, ct);

            if (response.IsSuccessStatusCode)
            {
                _logger.LogDebug(
                    "Event log accepted: {EventType} {SubjectId}. HTTP {StatusCode}.",
                    payload.EventType, payload.SubjectId, (int)response.StatusCode);
            }
            else
            {
                var body = await response.Content.ReadAsStringAsync(ct);
                _logger.LogWarning(
                    "Event log for {EventType} {SubjectId} returned HTTP {StatusCode}: {Body}.",
                    payload.EventType, payload.SubjectId, (int)response.StatusCode, body);
            }
        }
        catch (Exception ex)
        {
            // Event log failure must never surface to the caller.
            _logger.LogError(ex,
                "Failed to send event log for {EventType} {SubjectId}.",
                payload.EventType, payload.SubjectId);
        }
    }
}
