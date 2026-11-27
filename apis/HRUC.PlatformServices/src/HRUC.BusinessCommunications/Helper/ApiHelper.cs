using System.Text;
using System.Text.Json;
using HRUC.BusinessCommunications.Interfaces;
using Microsoft.Extensions.Logging;

namespace HRUC.BusinessCommunications.Helpers;

public sealed class ApiHelper : IApiHelper
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<ApiHelper> _logger;

    private static readonly JsonSerializerOptions JsonOptions =
        new(JsonSerializerDefaults.Web);

    public ApiHelper(
        HttpClient httpClient,
        ILogger<ApiHelper> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
    }

    public async Task<ApiPostResult> PostJsonAsync<T>(
        string url,
        T payload,
        CancellationToken cancellationToken = default)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(url);
        ArgumentNullException.ThrowIfNull(payload);

        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) ||
            uri.Scheme != Uri.UriSchemeHttps)
        {
            throw new ArgumentException(
                "A valid HTTPS URL is required.",
                nameof(url));
        }

        // Serialise the payload before transmission.
        string jsonPayload = JsonSerializer.Serialize(
            payload,
            JsonOptions);

        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            uri)
        {
            Content = new StringContent(
                jsonPayload,
                Encoding.UTF8,
                "application/json")
        };

        // Explicitly set the content length.
        request.Content.Headers.ContentLength =
            Encoding.UTF8.GetByteCount(jsonPayload);

        // Disable chunked transfer encoding.
        request.Headers.TransferEncodingChunked = false;

        _logger.LogInformation(
            "Posting notification to Logic App host {Host}. " +
            "Content-Length: {ContentLength} bytes.",
            uri.Host,
            request.Content.Headers.ContentLength);

        using var response = await _httpClient.SendAsync(
            request,
            cancellationToken);

        string responseBody = await response.Content
            .ReadAsStringAsync(cancellationToken);

        _logger.LogInformation(
            "Logic App returned HTTP status {StatusCode}.",
            (int)response.StatusCode);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogError(
                "HTTP POST failed. Status: {StatusCode}, " +
                "Reason: {ReasonPhrase}.",
                (int)response.StatusCode,
                response.ReasonPhrase);

            throw new HttpRequestException(
                $"HTTP POST failed. Status: " +
                $"{(int)response.StatusCode} " +
                $"({response.ReasonPhrase}).",
                null,
                response.StatusCode);
        }

        return new ApiPostResult(
            response.StatusCode,
            responseBody);
    }
}