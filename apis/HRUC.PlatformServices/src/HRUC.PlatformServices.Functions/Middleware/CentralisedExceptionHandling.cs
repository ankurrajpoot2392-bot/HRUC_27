
using System.Diagnostics;
using HRUC.LoggingAndAudit.Exceptions;
using HRUC.LoggingAndAudit.Interfaces;
using HRUC.LoggingAndAudit.Models;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Middleware;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using HRUC.LoggingAndAudit.Services;

namespace HRUC.PlatformServices.Functions.Middleware;

public sealed class CentralisedExceptionHandling
    : IFunctionsWorkerMiddleware
{
    private readonly IPlatformEventWriter _platformEventWriter;
    private readonly ILogger<CentralisedExceptionHandling> _logger;
    private readonly IConfiguration _configuration;

    public CentralisedExceptionHandling(
        IPlatformEventWriter platformEventWriter,
        ILogger<CentralisedExceptionHandling> logger,
        IConfiguration configuration)
    {
        _platformEventWriter = platformEventWriter;
        _logger = logger;
        _configuration = configuration;
    }

    public async Task Invoke(
        FunctionContext context,
        FunctionExecutionDelegate next)
    {
        try
        {
            await next(context);
        }
        catch (OperationCanceledException)
            when (context.CancellationToken.IsCancellationRequested)
        {
            // Preserve genuine cancellation behaviour.
            throw;
        }
        catch (PlatformException exception)
        {
            var platformEvent = exception.PlatformEvent;

            EnrichEvent(platformEvent, context);

            platformEvent.StatusCode ??=
                (int)exception.StatusCode;

            platformEvent.Properties ??=
                new Dictionary<string, object>();

            platformEvent.Properties.TryAdd(
                "ExceptionType",
                exception.GetType().FullName ?? "PlatformException");

            await TryWriteEventAsync(platformEvent);

            _logger.LogError(
                exception,
                "Platform exception in {FunctionName}. " +
                "EventId={EventId}, CorrelationId={CorrelationId}, InvocationId={InvocationId}",
                context.FunctionDefinition.Name,
                platformEvent.EventId,
                platformEvent.CorrelationId,
                context.InvocationId);

            throw;
        }
        
        catch (Exception exception)
        {
            // 1. Automatically classify the exception.
            var classification =
                ExceptionClassifier.Classify(exception);

            // 2. Build the PlatformEvent using existing enums.
            var platformEvent = new PlatformEvent
            {
                EventType = classification.EventType,
                EventCategory = classification.EventCategory,
                Severity = classification.Severity,

                Message = exception.Message,
                Outcome = "Failed",

                StatusCode = 500,
                IsAudit = false
            };

            // 3. Add application, service, function
            // and correlation information.
            EnrichEvent(platformEvent, context);

            // 4. Store exception metadata.
            platformEvent.Properties ??=
                new Dictionary<string, object>();

            platformEvent.Properties.TryAdd(
                "ExceptionType",
                exception.GetType().FullName ?? "Exception");

            platformEvent.Properties.TryAdd(
                "ExceptionMessage",
                exception.Message);

            // 5. Write to Log Analytics through existing writer.
            await TryWriteEventAsync(platformEvent);

            // 6. Continue reporting the exception
            // to Application Insights.
            _logger.LogError(
                exception,
                "Unhandled exception in {FunctionName}. " +
                "EventId={EventId}, EventCategory={EventCategory}, " +
                "CorrelationId={CorrelationId}, InvocationId={InvocationId}",
                context.FunctionDefinition.Name,
                platformEvent.EventId,
                platformEvent.EventCategory,
                platformEvent.CorrelationId,
                context.InvocationId);

            // 7. Preserve the original exception.
            throw;
        }

    }

    private void EnrichEvent(
        PlatformEvent platformEvent,
        FunctionContext context)
    {
        platformEvent.ApplicationName =
            string.IsNullOrWhiteSpace(platformEvent.ApplicationName)
                ? _configuration["EventLog:ApplicationName"]
                    ?? "Unknown"
                : platformEvent.ApplicationName;

        platformEvent.ServiceName =
            string.IsNullOrWhiteSpace(platformEvent.ServiceName)
                ? _configuration["EventLog:ServiceName"]
                    ?? "Unknown"
                : platformEvent.ServiceName;

        platformEvent.Component =
            string.IsNullOrWhiteSpace(platformEvent.Component)
                ? context.FunctionDefinition.Name
                : platformEvent.Component;

        platformEvent.OperationName =
            string.IsNullOrWhiteSpace(platformEvent.OperationName)
                ? context.FunctionDefinition.Name
                : platformEvent.OperationName;

        var clientCorrelationId = context.Items.TryGetValue(
            HttpLoggingMiddleware.ClientCorrelationIdContextKey,
            out var correlationValue)
            ? correlationValue as string
            : null;

        platformEvent.CorrelationId ??=
            clientCorrelationId ?? context.InvocationId;

        platformEvent.TraceId ??=
            Activity.Current?.TraceId.ToString();

        platformEvent.Properties ??=
            new Dictionary<string, object>();

        platformEvent.Properties.TryAdd(
            "FunctionName",
            context.FunctionDefinition.Name);

        platformEvent.Properties.TryAdd(
            "InvocationId",
            context.InvocationId);

        if (!string.IsNullOrWhiteSpace(clientCorrelationId))
        {
            platformEvent.Properties.TryAdd(
                "ClientCorrelationId",
                clientCorrelationId);
        }
    }

    private async Task TryWriteEventAsync(
        PlatformEvent platformEvent)
    {
        try
        {
            using var timeout =
                new CancellationTokenSource(
                    TimeSpan.FromSeconds(10));

            await _platformEventWriter.WriteAsync(
                platformEvent,
                timeout.Token);
        }
        catch (Exception loggingException)
        {
            // A telemetry failure must not replace
            // the original business exception.
            _logger.LogError(
                loggingException,
                "Failed to persist PlatformEvent {EventId}.",
                platformEvent.EventId);
        }
    }
}
