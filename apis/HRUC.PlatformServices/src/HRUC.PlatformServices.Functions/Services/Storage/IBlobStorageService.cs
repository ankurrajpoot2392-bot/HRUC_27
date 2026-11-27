namespace HRUC.PlatformServices.Functions.Services.Storage;

public interface IBlobStorageService
{
    /// <summary>
    /// Uploads a stream to private blob storage and returns its URL.
    /// </summary>
    Task<string> UploadAsync(Stream content, string fileName, string contentType, Guid uploaderId, CancellationToken ct = default);

    Task<string?> GetOwnedAttachmentPathAsync(string path, Guid uploaderId, CancellationToken ct = default);
    Task<(Stream Content, string ContentType, string FileName)?> OpenAttachmentAsync(string path, CancellationToken ct = default);
}
