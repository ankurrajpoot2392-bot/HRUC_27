namespace HRUC.Staffing.Common;

using Azure.Identity;
using Azure.Storage.Blobs;
using Azure.Storage.Sas;
using Azure.Storage.Blobs.Models;

public sealed record BlobPathInfo(
    string StorageAccountName,
    string ContainerName,
    string FolderPath,
    string BlobName,
    string FileName,
    Uri BlobUri);

public static class BlobSasService
{
    // Extract parameters from the full blob URL
    public static BlobPathInfo ParseBlobPath(string path)
    {
        if (!Uri.TryCreate(path, UriKind.Absolute, out var uri) ||
            uri.Scheme != Uri.UriSchemeHttps ||
            uri.AbsolutePath.EndsWith('/'))
        {
            throw new ArgumentException(
                "A valid HTTPS blob URL is required.", nameof(path));
        }

        // This helper supports standard Azure Blob endpoints.
        // Reject arbitrary hosts to avoid credential forwarding.
        var host = uri.Host;

        string[] supportedSuffixes =
        {
            ".blob.core.windows.net",
            ".blob.core.usgovcloudapi.net",
            ".blob.core.chinacloudapi.cn"
        };

        if (!supportedSuffixes.Any(suffix =>
                host.EndsWith(suffix, StringComparison.OrdinalIgnoreCase)))
        {
            throw new ArgumentException(
                "Unsupported Azure Blob Storage endpoint.", nameof(path));
        }

        var builder = new BlobUriBuilder(uri);

        if (string.IsNullOrWhiteSpace(builder.AccountName) ||
            string.IsNullOrWhiteSpace(builder.BlobContainerName) ||
            string.IsNullOrWhiteSpace(builder.BlobName))
        {
            throw new ArgumentException(
                "URL must contain an account, container and blob.", nameof(path));
        }

        var blobName = builder.BlobName;
        var lastSlash = blobName.LastIndexOf('/');

        var folderPath = lastSlash >= 0
            ? blobName[..lastSlash]
            : string.Empty;

        var fileName = blobName[(lastSlash + 1)..];

        if (string.IsNullOrEmpty(fileName))
            throw new ArgumentException("URL must reference a file.", nameof(path));

        // Clear any existing query credentials.
        builder.Sas = null;
        builder.Query = string.Empty;

        return new BlobPathInfo(
            builder.AccountName,
            builder.BlobContainerName,
            folderPath,
            blobName,
            fileName,
            builder.ToUri());
    }

    // Generate a read-only SAS URL
    public static async Task<string> GenerateDownloadUrlAsync(
        string path,
        int expiryHours = 72,
        Guid userObjectId = default,
        CancellationToken cancellationToken = default)
    {
        if (expiryHours < 1 || expiryHours > 24 * 7)
            throw new ArgumentOutOfRangeException(nameof(expiryHours));

        if (userObjectId == Guid.Empty)
            throw new ArgumentException("A delegated user object ID is required.", nameof(userObjectId));

        var info = ParseBlobPath(path);

        var serviceUri = new Uri(
            $"{info.BlobUri.Scheme}://{info.BlobUri.Authority}");

        var serviceClient = new BlobServiceClient(
            serviceUri,
            new DefaultAzureCredential());

        var now = DateTimeOffset.UtcNow;
        var startsOn = now.AddMinutes(-5);
        var expiresOn = now.AddHours(expiryHours);

        var keyResponse = await serviceClient.GetUserDelegationKeyAsync(
            new BlobGetUserDelegationKeyOptions(expiresOn)
            {
                StartsOn = startsOn
            }, cancellationToken);

        var sasBuilder = new BlobSasBuilder
        {
            BlobContainerName = info.ContainerName,
            BlobName = info.BlobName,
            Resource = "b",
            StartsOn = startsOn,
            ExpiresOn = expiresOn,
            Protocol = SasProtocol.Https,
            DelegatedUserObjectId = userObjectId.ToString()
        };

        sasBuilder.SetPermissions(BlobSasPermissions.Read);

        var sas = sasBuilder.ToSasQueryParameters(
            keyResponse.Value,
            info.StorageAccountName);

        var urlBuilder = new BlobUriBuilder(info.BlobUri)
        {
            Sas = sas
        };

        return urlBuilder.ToUri().ToString();
    }
}
