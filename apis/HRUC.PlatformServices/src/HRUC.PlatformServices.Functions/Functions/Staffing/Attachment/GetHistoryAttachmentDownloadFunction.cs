using HRUC.PlatformServices.Functions.Extensions;
using HRUC.PlatformServices.Functions.Security;
using HRUC.PlatformServices.Functions.Services.Storage;
using HRUC.Staffing.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.Attachment;

public sealed class GetHistoryAttachmentDownloadFunction(
    IUserDetailService users,
    IRequisitionService requisitions,
    IFinanceDecisionService financeDecisions,
    IBlobStorageService storage,
    ILogger<GetHistoryAttachmentDownloadFunction> logger)
{
    [Function(nameof(GetHistoryAttachmentDownload))]
    public async Task<IActionResult> GetHistoryAttachmentDownload(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get",
            Route = "requisitions/{id:int}/approval-history/{historyId:long}/attachment")] HttpRequest request,
        int id,
        long historyId)
    {
        if (CallerIdentity.GetObjectId(request) is not { } viewerId)
            return ApiResults.Unauthorized();

        var cancellationToken = request.HttpContext.RequestAborted;
        try
        {
            var principalId = await users.GetActiveUserIdAsync(viewerId, CallerIdentity.GetEmail(request), cancellationToken);
            if (principalId is null || await requisitions.GetByIdAsync(id, principalId.Value) is null)
                return ApiResults.NotFound("Request not found.");

            var history = await financeDecisions.GetHistoryAsync(id, cancellationToken);
            var path = history.FirstOrDefault(item => item.StaffingRequestStatusHistoryId == historyId)?.AttachmentPath;
            if (string.IsNullOrWhiteSpace(path))
                return ApiResults.NotFound("Business justification document not found.");

            if (await storage.OpenAttachmentAsync(path, cancellationToken) is not { } download)
                return ApiResults.NotFound("Business justification document not found.");

            request.HttpContext.Response.Headers.CacheControl = "no-store";
            request.HttpContext.Response.Headers.Append("Access-Control-Expose-Headers", "Content-Disposition");
            return new FileStreamResult(download.Content, download.ContentType)
            {
                FileDownloadName = download.FileName
            };
        }
        catch (Exception ex) when (!cancellationToken.IsCancellationRequested)
        {
            logger.LogError(ex, "Could not prepare attachment {HistoryId} for request {RequestId}.", historyId, id);
            return ApiResults.InternalError("Unable to prepare the business justification document.");
        }
    }
}
