using System.Diagnostics;
using System.Text;
using Microsoft.AspNetCore.Http;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Azure.Functions.Worker.Middleware;
using Microsoft.Extensions.Logging;

public sealed class HttpLoggingMiddleware
    : IFunctionsWorkerMiddleware
{
    public const string ClientCorrelationIdContextKey = "ClientCorrelationId";

    private const int MaxLoggedPayloadCharacters = 8192;

    private readonly ILogger<HttpLoggingMiddleware> _logger;

    public HttpLoggingMiddleware(
        ILogger<HttpLoggingMiddleware> logger)
    {
        _logger = logger;
    }

    public async Task Invoke(
        FunctionContext context,
        FunctionExecutionDelegate next)
    {
        var request = await context.GetHttpRequestDataAsync();

        if (request == null)
        {
            await next(context);
            return;
        }

        var stopwatch = Stopwatch.StartNew();

        var correlationId = GetOrCreateCorrelationId(request);
        context.Items[ClientCorrelationIdContextKey] = correlationId;

        var functionName =
            context.FunctionDefinition.Name;

        int? statusCode = null;

        try
        {
            await LogRequestPayloadAsync(
                context.GetHttpContext()?.Request,
                functionName,
                correlationId,
                context.CancellationToken);

            await next(context);

            var response = context.GetHttpResponseData();

            if (response != null)
            {
                statusCode = (int)response.StatusCode;
                response.Headers.Add("X-Correlation-ID", correlationId);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "HTTP API failed. Function={FunctionName}, " +
                "Method={Method}, Path={Path}, " +
                "CorrelationId={CorrelationId}, InvocationId={InvocationId}",
                functionName,
                request.Method,
                request.Url.AbsolutePath,
                correlationId,
                context.InvocationId);

            throw;
        }
        finally
        {
            stopwatch.Stop();

            _logger.LogInformation(
                "HTTP API completed. " +
                "Function={FunctionName}, " +
                "Method={Method}, " +
                "Path={Path}, " +
                "StatusCode={StatusCode}, " +
                "DurationMs={DurationMs}, " +
                "CorrelationId={CorrelationId}, " +
                "InvocationId={InvocationId}",
                functionName,
                request.Method,
                request.Url.AbsolutePath,
                statusCode,
                stopwatch.ElapsedMilliseconds,
                correlationId,
                context.InvocationId);
        }
    }

    private async Task LogRequestPayloadAsync(
        HttpRequest? request,
        string functionName,
        string correlationId,
        CancellationToken cancellationToken)
    {
        if (!_logger.IsEnabled(LogLevel.Information) ||
            request is null ||
            !request.HasJsonContentType() ||
            request.ContentLength == 0)
        {
            return;
        }

        request.EnableBuffering();
        var body = request.Body;
        var originalPosition = body.Position;

        try
        {
            var encoding = request.GetTypedHeaders().ContentType?.Encoding ?? Encoding.UTF8;
            using var reader = new StreamReader(body, encoding, leaveOpen: true);
            var buffer = new char[MaxLoggedPayloadCharacters + 1];
            var charactersRead = await reader.ReadBlockAsync(buffer.AsMemory(), cancellationToken);

            if (charactersRead > 0)
            {
                _logger.LogInformation(
                    "HTTP request payload. Function={FunctionName}, CorrelationId={CorrelationId}, " +
                    "Payload={Payload}, PayloadTruncated={PayloadTruncated}",
                    functionName,
                    correlationId,
                    new string(buffer, 0, Math.Min(charactersRead, MaxLoggedPayloadCharacters)),
                    charactersRead > MaxLoggedPayloadCharacters);
            }
        }
        catch (IOException ex)
        {
            _logger.LogDebug(ex, "Unable to read the HTTP request payload for {CorrelationId}.", correlationId);
        }
        finally
        {
            body.Position = originalPosition;
        }
    }

    private static string GetOrCreateCorrelationId(HttpRequestData request)
    {
        if (request.Headers.TryGetValues("X-Correlation-ID", out var values) &&
            Guid.TryParse(values.FirstOrDefault(), out var correlationId))
        {
            return correlationId.ToString("D");
        }

        return Guid.NewGuid().ToString("D");
    }
}
