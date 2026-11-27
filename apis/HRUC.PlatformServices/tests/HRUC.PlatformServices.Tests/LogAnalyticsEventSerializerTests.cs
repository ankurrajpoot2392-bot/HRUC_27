using System.Text.Json;
using HRUC.LoggingAndAudit.Models;
using HRUC.LoggingAndAudit.Services;
using Xunit;

namespace HRUC.PlatformServices.Tests;

public sealed class LogAnalyticsEventSerializerTests
{
    [Fact]
    public void PreservesExistingLawSchemaAndExcludesDatabaseOnlyAuditDetails()
    {
        var source = TestEvents.Audit();
        source.Audit!.ActorEmail = "private@example.org";
        using var payload = JsonDocument.Parse(LogAnalyticsEventSerializer.Serialize(source).ToString());
        Assert.False(payload.RootElement.TryGetProperty("Audit", out _));
        Assert.Equal(source.EventId, payload.RootElement.GetProperty("EventId").GetString());
        Assert.True(payload.RootElement.GetProperty("IsAudit").GetBoolean());
        Assert.Equal((int)source.EventType, payload.RootElement.GetProperty("EventType").GetInt32());
        var expected = typeof(PlatformEvent).GetProperties().Where(property => property.Name != "Audit")
            .Select(property => property.Name).OrderBy(name => name);
        Assert.Equal(expected, payload.RootElement.EnumerateObject().Select(property => property.Name).OrderBy(name => name));
    }

    [Fact]
    public void AuditDetailsCanStillBeDeserializedFromHttpJson()
    {
        var source = JsonSerializer.Deserialize<PlatformEvent>(
            """{"isAudit":true,"audit":{"useCaseCode":"StaffRecruitment"}}""",
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
        Assert.True(source!.IsAudit);
        Assert.Equal("StaffRecruitment", source.Audit!.UseCaseCode);
    }
}
