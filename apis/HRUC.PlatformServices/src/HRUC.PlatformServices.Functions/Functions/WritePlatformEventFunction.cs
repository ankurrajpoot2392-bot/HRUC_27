using System.Net;
using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using HRUC.LoggingAndAudit.Interfaces;
using HRUC.LoggingAndAudit.Models;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;

namespace HRUC.PlatformServices.Functions.Functions;

public sealed class WritePlatformEventFunction
{
    private readonly IPlatformEventWriter _platformEventWriter;

    public WritePlatformEventFunction(
        IPlatformEventWriter platformEventWriter)
    {
        _platformEventWriter = platformEventWriter;
    }

    [Function("WritePlatformEvent")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(
            AuthorizationLevel.Anonymous,
            "post",
            Route = "logging/events")]
        HttpRequestData request,
        CancellationToken cancellationToken)
    {
        PlatformEvent? platformEvent;
        try
        {
            platformEvent = await request.ReadFromJsonAsync<PlatformEvent>(cancellationToken);
        }
        catch (JsonException)
        {
            return await BadRequestAsync(request, "Request body must be valid event JSON.", cancellationToken);
        }

        if (platformEvent is null)
        {
            return await BadRequestAsync(request, "Request body is required.", cancellationToken);
        }

        try
        {
            await _platformEventWriter.WriteAsync(platformEvent, cancellationToken);
        }
        catch (ValidationException exception)
        {
            return await BadRequestAsync(request, exception.Message, cancellationToken);
        }

        var response =
            request.CreateResponse(HttpStatusCode.Accepted);

        await response.WriteAsJsonAsync(
            new
            {
                eventId = platformEvent.EventId,
                status = "Accepted"
            },
            cancellationToken);

        return response;
    }

    private static async Task<HttpResponseData> BadRequestAsync(
        HttpRequestData request, string message, CancellationToken cancellationToken)
    {
        var response = request.CreateResponse(HttpStatusCode.BadRequest);
        await response.WriteAsJsonAsync(new { error = message }, cancellationToken);
        return response;
    }
}
