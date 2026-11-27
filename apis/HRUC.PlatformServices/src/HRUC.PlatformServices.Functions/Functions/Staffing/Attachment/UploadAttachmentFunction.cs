using HRUC.PlatformServices.Functions.Extensions;
using HRUC.PlatformServices.Functions.Security;
using HRUC.PlatformServices.Functions.Services.Storage;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Functions.Staffing.Attachment;

/// <summary>
/// POST /api/upload/attachment
///
/// Accepts a single file via multipart/form-data (field name: "file") and stores it in
/// Azure Blob Storage. Returns the blob URL so the caller can include it in a subsequent
/// resubmit request.
///
/// Max file size: 10 MB. Allowed types: PDF, Word, Excel, images, plain text.
///
/// Response:
///   OK:    200 { "success": true, "data": { "url": "https://..." } }
///   Error: 400 / 500 with { "success": false, "message": "..." }
/// </summary>
public sealed class UploadAttachmentFunction
{
    private static readonly HashSet<string> _allowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "image/jpeg",
        "image/png",
        "image/gif",
        "text/plain",
    };

    private const long MaxFileSizeBytes = 10 * 1024 * 1024; // 10 MB

    private readonly IBlobStorageService _blobStorageService;
    private readonly ILogger<UploadAttachmentFunction> _logger;

    public UploadAttachmentFunction(IBlobStorageService blobStorageService, ILogger<UploadAttachmentFunction> logger)
    {
        _blobStorageService = blobStorageService;
        _logger             = logger;
    }

    [Function(nameof(UploadAttachment))]
    public async Task<IActionResult> UploadAttachment(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "upload/attachment")] HttpRequest req)
    {
        if (CallerIdentity.GetObjectId(req) is not { } uploaderId)
            return ApiResults.Unauthorized();

        if (!req.HasFormContentType)
            return ApiResults.BadRequest("Request must be multipart/form-data.");

        IFormFile? file;
        try
        {
            var form = await req.ReadFormAsync(req.HttpContext.RequestAborted);
            file = form.Files.GetFile("file");
        }
        catch (Exception ex)
        {
            _logger.LogWarning("Failed to read form: {Message}", ex.Message);
            return ApiResults.BadRequest("Could not read uploaded file.");
        }

        if (file is null || file.Length == 0)
            return ApiResults.BadRequest("No file was uploaded. Use form field name \"file\".");

        if (file.Length > MaxFileSizeBytes)
            return ApiResults.BadRequest($"File exceeds the maximum allowed size of 10 MB.");

        var contentType = file.ContentType ?? "application/octet-stream";
        if (!_allowedContentTypes.Contains(contentType))
            return ApiResults.BadRequest($"File type '{contentType}' is not permitted. Allowed types: PDF, Word, Excel, image, plain text.");

        try
        {
            await using var stream = file.OpenReadStream();
            var url = await _blobStorageService.UploadAsync(
                stream, file.FileName, contentType, uploaderId, req.HttpContext.RequestAborted);

            _logger.LogInformation("Attachment uploaded: {FileName} → {Url}", file.FileName, url);
            return ApiResults.Ok(new { url });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to upload attachment '{FileName}'.", file.FileName);
            return ApiResults.InternalError("Unable to upload the attachment. Please try again.");
        }
    }
}
