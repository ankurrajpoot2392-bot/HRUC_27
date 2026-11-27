using System.Reflection;
using System.Security.Claims;
using System.Text;
using HRUC.PlatformServices.Functions.Functions.Staffing.Attachment;
using HRUC.PlatformServices.Functions.Services.Storage;
using HRUC.Staffing.Models;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace HRUC.PlatformServices.Tests;

public sealed class GetHistoryAttachmentDownloadFunctionTests
{
    [Theory]
    [InlineData(false, false, 404)]
    [InlineData(true, false, 404)]
    [InlineData(true, true, 200)]
    public async Task StreamsFileOnlyForAnAccessibleRequestAndMatchingHistoryItem(
        bool hasRequestAccess, bool historyMatches, int expectedStatus)
    {
        const string savedPath = "https://example.blob.core.windows.net/attachments/report.pdf?sig=old";
        var viewerId = Guid.NewGuid();
        var context = new DefaultHttpContext
        {
            User = new ClaimsPrincipal(new ClaimsIdentity(
                [new Claim("oid", viewerId.ToString()), new Claim("preferred_username", "viewer@example.invalid")], "test"))
        };
        context.Request.Headers["X-User-Id"] = "999";
        await using var content = new MemoryStream(Encoding.UTF8.GetBytes("attachment contents"));
        var opened = false;
        var function = new GetHistoryAttachmentDownloadFunction(
            Stub<IUserDetailService>(args =>
            {
                Assert.Equal(viewerId, args[0]);
                Assert.Equal("viewer@example.invalid", args[1]);
                return Task.FromResult<int?>(42);
            }),
            Stub<IRequisitionService>(args =>
            {
                Assert.Equal(12, args[0]);
                Assert.Equal(42, args[1]);
                return Task.FromResult<StaffingRequestDetail?>(hasRequestAccess ? new() : null);
            }),
            Stub<IFinanceDecisionService>(args =>
            {
                Assert.True(hasRequestAccess);
                Assert.Equal(12L, args[0]);
                return Task.FromResult<IEnumerable<FinanceDecisionHistoryItem>>([
                    new() { StaffingRequestStatusHistoryId = historyMatches ? 23 : 24, AttachmentPath = savedPath }
                ]);
            }),
            Stub<IBlobStorageService>(args =>
            {
                Assert.Equal(savedPath, args[0]);
                opened = true;
                return Task.FromResult<(Stream Content, string ContentType, string FileName)?>(
                    (content, "application/pdf", "report.pdf"));
            }),
            NullLogger<GetHistoryAttachmentDownloadFunction>.Instance);

        var result = await function.GetHistoryAttachmentDownload(context.Request, 12, 23);

        Assert.Equal(expectedStatus == 200, opened);
        if (expectedStatus == 200)
        {
            var file = Assert.IsType<FileStreamResult>(result);
            Assert.Same(content, file.FileStream);
            Assert.Equal("application/pdf", file.ContentType);
            Assert.Equal("report.pdf", file.FileDownloadName);
            Assert.Equal("no-store", context.Response.Headers.CacheControl.ToString());
            Assert.Equal("Content-Disposition", context.Response.Headers["Access-Control-Expose-Headers"].ToString());

            using var services = new ServiceCollection().AddLogging().AddMvcCore().Services.BuildServiceProvider();
            await using var body = new MemoryStream();
            context.RequestServices = services;
            context.Response.Body = body;
            await file.ExecuteResultAsync(new ActionContext(context, new RouteData(), new ActionDescriptor()));
            Assert.Contains("filename*=UTF-8''report.pdf", context.Response.Headers.ContentDisposition.ToString());
            Assert.Equal("attachment contents", Encoding.UTF8.GetString(body.ToArray()));
        }
        else
        {
            Assert.Equal(expectedStatus, Assert.IsType<ContentResult>(result).StatusCode);
        }
    }

    private static T Stub<T>(Func<object?[], object?> invoke) where T : class
    {
        var service = DispatchProxy.Create<T, ServiceStub>();
        ((ServiceStub)(object)service).Handler = invoke;
        return service;
    }

    public class ServiceStub : DispatchProxy
    {
        public Func<object?[], object?> Handler { get; set; } = null!;

        protected override object? Invoke(MethodInfo? targetMethod, object?[]? args) => Handler(args!);
    }
}
