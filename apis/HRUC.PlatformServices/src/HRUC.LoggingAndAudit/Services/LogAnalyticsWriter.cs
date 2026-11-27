using Azure;
using Azure.Monitor.Ingestion;
using HRUC.LoggingAndAudit.Configuration;
using HRUC.LoggingAndAudit.Interfaces;
using HRUC.LoggingAndAudit.Models;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace HRUC.LoggingAndAudit.Services;

public sealed class LogAnalyticsWriter : ILogAnalyticsWriter
{
    private readonly LogsIngestionClient _client;
    private readonly LogAnalyticsOptions _options;
    private readonly ILogger<LogAnalyticsWriter> _logger;

    public LogAnalyticsWriter(
        LogsIngestionClient client,
        IOptions<LogAnalyticsOptions> options,
        ILogger<LogAnalyticsWriter> logger)
    {
        _client = client;
        _options = options.Value;
        _logger = logger;
    }

    public async Task WriteAsync(
        PlatformEvent platformEvent,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(platformEvent);

        if (platformEvent.TimeGenerated == default)
        {
            platformEvent.TimeGenerated = DateTime.UtcNow;
        }

        if (string.IsNullOrWhiteSpace(platformEvent.EventId))
        {
            platformEvent.EventId = Guid.NewGuid().ToString();
        }

        try
        {
            BinaryData payload = LogAnalyticsEventSerializer.Serialize(platformEvent);

            await _client.UploadAsync(
                ruleId: _options.DcrImmutableId,
                streamName: _options.StreamName,
                logs: new[] { payload },
                cancellationToken: cancellationToken);

            _logger.LogInformation(
                "Event {EventId} successfully sent to Log Analytics.",
                platformEvent.EventId);
        }
        catch (AggregateException ex)
        {
            _logger.LogError(
                ex,
                "Log Analytics upload failed for EventId {EventId}. " +
                "AggregateException contains {InnerExceptionCount} inner exception(s).",
                platformEvent.EventId,
                ex.InnerExceptions.Count);

            foreach (var innerException in ex.InnerExceptions)
            {
                if (innerException is RequestFailedException requestFailed)
                {
                    _logger.LogError(
                        "Azure Monitor ingestion failed. " +
                        "Status={Status}, ErrorCode={ErrorCode}, Message={Message}",
                        requestFailed.Status,
                        requestFailed.ErrorCode,
                        requestFailed.Message);
                }
                else
                {
                    _logger.LogError(
                        innerException,
                        "Inner Log Analytics ingestion exception: {Message}",
                        innerException.Message);
                }
            }

            throw;
        }
        catch (RequestFailedException ex)
        {
            _logger.LogError(
                ex,
                "Azure Monitor ingestion failed for EventId {EventId}. " +
                "Status={Status}, ErrorCode={ErrorCode}, Message={Message}",
                platformEvent.EventId,
                ex.Status,
                ex.ErrorCode,
                ex.Message);

            throw;
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "Unexpected error writing EventId {EventId} to Log Analytics. " +
                "ExceptionType={ExceptionType}, Message={Message}",
                platformEvent.EventId,
                ex.GetType().FullName,
                ex.Message);

            throw;
        }
    }
}
