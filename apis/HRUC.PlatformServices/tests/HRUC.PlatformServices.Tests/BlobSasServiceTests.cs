using HRUC.Staffing.Common;
using Xunit;

namespace HRUC.PlatformServices.Tests;

public sealed class BlobSasServiceTests
{
    [Theory]
    [InlineData("windows.net")]
    [InlineData("usgovcloudapi.net")]
    [InlineData("chinacloudapi.cn")]
    public void ParseBlobPathExtractsNestedFile(string cloudSuffix)
    {
        var path = $"https://examplestorage.blob.core.{cloudSuffix}/attachments/folder/nested/report.pdf";

        var result = BlobSasService.ParseBlobPath(path);

        Assert.Equal("examplestorage", result.StorageAccountName);
        Assert.Equal("attachments", result.ContainerName);
        Assert.Equal("folder/nested", result.FolderPath);
        Assert.Equal("folder/nested/report.pdf", result.BlobName);
        Assert.Equal("report.pdf", result.FileName);
        Assert.Equal(new Uri(path), result.BlobUri);
    }

    [Fact]
    public void ParseBlobPathAcceptsFileAtContainerRoot()
    {
        var result = BlobSasService.ParseBlobPath(
            "https://examplestorage.blob.core.windows.net/attachments/report.pdf");

        Assert.Equal(string.Empty, result.FolderPath);
        Assert.Equal("report.pdf", result.BlobName);
        Assert.Equal("report.pdf", result.FileName);
    }

    [Fact]
    public void ParseBlobPathPreservesEscapedBlobName()
    {
        var result = BlobSasService.ParseBlobPath(
            "https://examplestorage.blob.core.windows.net/attachments/folder/My%20report%20%231%2B.pdf");

        Assert.Equal("folder/My report #1+.pdf", result.BlobName);
        Assert.Equal("My report #1+.pdf", result.FileName);
        Assert.Equal("/attachments/folder/My%20report%20%231%2B.pdf", result.BlobUri.AbsolutePath);
    }

    [Theory]
    [InlineData("?sv=2024-11-04&sp=r&sig=old-signature")]
    [InlineData("?custom=value")]
    [InlineData("?sv=2024-11-04&sp=r&sig=old-signature&custom=value")]
    public void ParseBlobPathRemovesExistingQueryCredentials(string query)
    {
        var result = BlobSasService.ParseBlobPath(
            "https://examplestorage.blob.core.windows.net/attachments/report.pdf" + query);

        Assert.Equal(string.Empty, result.BlobUri.Query);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("not a URL")]
    [InlineData("/attachments/report.pdf")]
    [InlineData("http://examplestorage.blob.core.windows.net/attachments/report.pdf")]
    [InlineData("https://example.com/attachments/report.pdf")]
    [InlineData("https://examplestorage.blob.core.windows.net.evil.example/attachments/report.pdf")]
    [InlineData("https://examplestorage.blob.core.windows.net/")]
    [InlineData("https://examplestorage.blob.core.windows.net/attachments")]
    [InlineData("https://examplestorage.blob.core.windows.net/attachments/")]
    public void ParseBlobPathRejectsInvalidPath(string? path)
    {
        var error = Assert.Throws<ArgumentException>(
            () => BlobSasService.ParseBlobPath(path!));

        Assert.Equal("path", error.ParamName);
    }

    [Fact]
    public void ParseBlobPathRejectsDirectoryUrl()
    {
        // BlobUriBuilder removes the trailing slash. The helper must validate
        // the original URL rather than silently signing a different blob.
        Assert.Throws<ArgumentException>(() => BlobSasService.ParseBlobPath(
            "https://examplestorage.blob.core.windows.net/attachments/folder/"));
    }

    [Theory]
    [InlineData(int.MinValue)]
    [InlineData(-1)]
    [InlineData(0)]
    [InlineData(169)]
    [InlineData(int.MaxValue)]
    public async Task GenerateDownloadUrlRejectsInvalidExpiryBeforeAuthentication(int expiryHours)
    {
        var error = await Assert.ThrowsAsync<ArgumentOutOfRangeException>(
            () => BlobSasService.GenerateDownloadUrlAsync(
                "https://examplestorage.blob.core.windows.net/attachments/report.pdf", expiryHours));

        Assert.Equal("expiryHours", error.ParamName);
    }

    [Fact]
    public async Task GenerateDownloadUrlRejectsEmptyViewerIdBeforeAuthentication()
    {
        var error = await Assert.ThrowsAsync<ArgumentException>(() =>
            BlobSasService.GenerateDownloadUrlAsync("https://examplestorage.blob.core.windows.net/attachments/report.pdf"));

        Assert.Equal("userObjectId", error.ParamName);
    }
}
