using Azure;
using Azure.Identity;
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using HRUC.Staffing.Common;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HRUC.PlatformServices.Functions.Services.Storage;

public sealed class BlobStorageService : IBlobStorageService
{
    private const string UploaderMetadataKey = "UploaderObjectId";
    private readonly BlobContainerClient? _container;
    private readonly ILogger<BlobStorageService> _logger;

    public BlobStorageService(IConfiguration configuration, ILogger<BlobStorageService> logger)
    {
        _logger = logger;

        // Priority: explicit BlobStorage:ConnectionString → AzureWebJobsStorage (Functions host storage).
        var connectionString =
            configuration["BlobStorage:ConnectionString"]
            ?? configuration["AzureWebJobsStorage"];

        var containerName = configuration["BlobStorage:ContainerName"] ?? "staffing-attachments";

        if (!Uri.TryCreate(connectionString, UriKind.Absolute, out var serviceUri))
        {
            _logger.LogWarning(
                "Blob storage is not configured. Set BlobStorage:ConnectionString or AzureWebJobsStorage " +
                "in local.settings.json / app settings. File uploads will be unavailable.");
            return;
        }

        var serviceClient = new BlobServiceClient(
            serviceUri,
            new DefaultAzureCredential());

        _container = serviceClient.GetBlobContainerClient(containerName);
    }

    public async Task<string> UploadAsync(
        Stream content, string fileName, string contentType, Guid uploaderId, CancellationToken ct = default)
    {
        if (_container is null)
            throw new InvalidOperationException(
                "Blob storage is not configured. Add BlobStorage:ConnectionString or AzureWebJobsStorage " +
                "to local.settings.json (or Azure app settings in production).");

        await _container.CreateIfNotExistsAsync(PublicAccessType.None, cancellationToken: ct);

        var blobName   = $"{DateTime.UtcNow:yyyyMMdd}/{Guid.NewGuid():N}_{SanitiseFileName(fileName)}";
        var blobClient = _container.GetBlobClient(blobName);

        await blobClient.UploadAsync(content, new BlobUploadOptions
        {
            HttpHeaders = new BlobHttpHeaders { ContentType = contentType },
            Metadata = new Dictionary<string, string> { [UploaderMetadataKey] = uploaderId.ToString() },
        }, ct);

        _logger.LogInformation("Uploaded attachment blob {BlobName}.", blobName);

        return blobClient.Uri.ToString();
    }

    public async Task<string?> GetOwnedAttachmentPathAsync(string path, Guid uploaderId, CancellationToken ct = default)
    {
        var attachment = FindConfiguredAttachment(path);
        if (attachment is null)
            return null;

        try
        {
            var properties = await _container!.GetBlobClient(attachment.BlobName).GetPropertiesAsync(cancellationToken: ct);
            return properties.Value.Metadata.TryGetValue(UploaderMetadataKey, out var uploader) &&
                Guid.TryParse(uploader, out var ownerId) && ownerId == uploaderId
                ? attachment.BlobUri.AbsoluteUri
                : null;
        }
        catch (RequestFailedException ex) when (ex.Status == 404)
        {
            return null;
        }
    }

    public async Task<(Stream Content, string ContentType, string FileName)?> OpenAttachmentAsync(
        string path, CancellationToken ct = default)
    {
        var attachment = FindConfiguredAttachment(path);
        if (attachment is null)
            return null;

        try
        {
            var response = await _container!.GetBlobClient(attachment.BlobName).DownloadStreamingAsync(cancellationToken: ct);
            var download = response.Value;
            return (download.Content, download.Details.ContentType ?? "application/octet-stream", attachment.FileName);
        }
        catch (RequestFailedException ex) when (ex.Status == 404)
        {
            return null;
        }
    }

    private BlobPathInfo? FindConfiguredAttachment(string path)
    {
        if (_container is null)
            throw new InvalidOperationException("Blob storage is not configured.");

        try
        {
            var attachment = BlobSasService.ParseBlobPath(path);
            return string.Equals(attachment.BlobUri.Authority, _container.Uri.Authority, StringComparison.OrdinalIgnoreCase) &&
                string.Equals(attachment.ContainerName, _container.Name, StringComparison.Ordinal)
                ? attachment
                : null;
        }
        catch (ArgumentException)
        {
            return null;
        }
    }

    private static string SanitiseFileName(string fileName)
    {
        var name = Path.GetFileNameWithoutExtension(fileName);
        var ext  = Path.GetExtension(fileName);
        var safe = string.Concat(name.Where(c => char.IsLetterOrDigit(c) || c == '-' || c == '_'));
        return $"{(safe.Length > 50 ? safe[..50] : safe)}{ext}";
    }
}
