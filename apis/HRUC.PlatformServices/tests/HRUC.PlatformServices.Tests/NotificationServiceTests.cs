using System.Net;
using System.Text;
using System.Text.Json;
using HRUC.Staffing.Models;
using HRUC.Staffing.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace HRUC.PlatformServices.Tests;

public sealed class NotificationServiceTests
{
    [Theory]
    [InlineData(1)]
    [InlineData(5)]
    public async Task SendsJsonObjectWithLogicAppFieldsForEachApprover(int approverCount)
    {
        using var handler = new RecordingHandler();
        using var client = new HttpClient(handler);
        var factory = new RecordingClientFactory(client);
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Notification:LogicAppUrl"] = "https://notifications.example.test/trigger",
                ["Notification:College"] = "HRUC",
                ["Notification:PortalBaseUrl"] = "https://portal.example.test/",
            })
            .Build();
        var service = new NotificationService(factory, configuration, NullLogger<NotificationService>.Instance);
        var recipients = Enumerable.Range(1, approverCount)
            .Select(index => $"approver{index}@example.test").ToArray();
        var requesterName = "A \"quoted\" name\nsecond line";

        await service.SendSubmissionNotificationAsync(
            new RequisitionSubmittedEvent
            {
                RequestId = 123,
                RequestNumber = "TSR-000123",
                RequesterEmail = "requester@example.test",
                RequesterName = requesterName,
                DepartmentName = "Engineering",
            },
            recipients.Select(email => new UserDetail { UserEmail = email }).ToList(),
            " requester@example.test, colleague@example.test ");

        Assert.Equal("LogicApp", factory.ClientName);
        Assert.Equal(approverCount, handler.Requests.Count);
        for (var index = 0; index < handler.Requests.Count; index++)
        {
            var request = handler.Requests[index];
            Assert.Equal(HttpMethod.Post, request.Method);
            Assert.Equal("https://notifications.example.test/trigger", request.Url);
            Assert.Equal("application/json", request.ContentType);
            Assert.Equal((long)Encoding.UTF8.GetByteCount(request.Body), request.ContentLength);
            Assert.NotEqual(true, request.TransferEncodingChunked);
            using var body = JsonDocument.Parse(request.Body);
            var payload = body.RootElement;
            Assert.Equal(JsonValueKind.Object, payload.ValueKind);
            Assert.Equal("TSR-000123", payload.GetProperty("requestId").GetString());
            Assert.Equal("HRUC", payload.GetProperty("college").GetString());
            Assert.Equal("Engineering", payload.GetProperty("department").GetString());
            Assert.Equal(requesterName, payload.GetProperty("requesterName").GetString());
            Assert.Equal(recipients[index], payload.GetProperty("to").GetString());
            Assert.Equal(new[] { "requester@example.test", "colleague@example.test" },
                payload.GetProperty("cc").EnumerateArray().Select(value => value.GetString()).ToArray());
            foreach (var link in new[] { "approvalLink", "rejectionLink", "descriptionLink" })
            {
                Assert.Equal("https://portal.example.test/temporary-staffing/requests",
                    payload.GetProperty(link).GetString());
            }
        }
    }

    private sealed class RecordingClientFactory(HttpClient client) : IHttpClientFactory
    {
        public string? ClientName { get; private set; }

        public HttpClient CreateClient(string name)
        {
            ClientName = name;
            return client;
        }
    }

    private sealed class RecordingHandler : HttpMessageHandler
    {
        public List<RecordedRequest> Requests { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests.Add(new RecordedRequest(
                request.Method,
                request.RequestUri!.AbsoluteUri,
                request.Content!.Headers.ContentType!.MediaType!,
                request.Content.Headers.ContentLength,
                request.Headers.TransferEncodingChunked,
                await request.Content.ReadAsStringAsync(cancellationToken)));
            return new HttpResponseMessage(HttpStatusCode.Accepted);
        }
    }

    private sealed record RecordedRequest(
        HttpMethod Method, string Url, string ContentType,
        long? ContentLength, bool? TransferEncodingChunked, string Body);
}
