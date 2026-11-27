using System.ComponentModel.DataAnnotations;
using HRUC.LoggingAndAudit.Interfaces;
using HRUC.LoggingAndAudit.Models;
using HRUC.LoggingAndAudit.Services;
using Xunit;

namespace HRUC.PlatformServices.Tests;

public sealed class PlatformEventWriterTests
{
    [Fact]
    public async Task NonAuditEventOnlyWritesToLogAnalytics()
    {
        var sinks = new RecordingWriters();
        var platformEvent = new PlatformEvent { EventId = "", TimeGenerated = default };
        await new PlatformEventWriter(sinks, sinks).WriteAsync(platformEvent);

        Assert.Same(platformEvent, Assert.Single(sinks.LogEvents));
        Assert.Empty(sinks.AuditEvents);
        Assert.True(Guid.TryParse(platformEvent.EventId, out _));
        Assert.Equal(DateTimeKind.Utc, platformEvent.TimeGenerated.Kind);
    }

    [Fact]
    public async Task AuditEventWritesToBothDestinationsWithTheSameIdAndCancellationToken()
    {
        var sinks = new RecordingWriters();
        var platformEvent = TestEvents.Audit();
        using var cancellation = new CancellationTokenSource();
        await new PlatformEventWriter(sinks, sinks).WriteAsync(platformEvent, cancellation.Token);

        Assert.Same(platformEvent, Assert.Single(sinks.LogEvents));
        Assert.Equal(Guid.Parse(platformEvent.EventId), Assert.Single(sinks.AuditEvents).EventId);
        Assert.All(sinks.Tokens, token => Assert.Equal(cancellation.Token, token));
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task EitherDestinationFailureIsPropagatedAndBothAreAttempted(bool sqlFails)
    {
        var sinks = new RecordingWriters { FailAudit = sqlFails, FailLog = !sqlFails };
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            new PlatformEventWriter(sinks, sinks).WriteAsync(TestEvents.Audit()));
        Assert.Single(sinks.LogEvents);
        Assert.Single(sinks.AuditEvents);
    }

    [Fact]
    public async Task InvalidAuditEventWritesToNeitherDestination()
    {
        var sinks = new RecordingWriters();
        var platformEvent = TestEvents.Audit();
        platformEvent.Audit = null;
        await Assert.ThrowsAsync<ValidationException>(() =>
            new PlatformEventWriter(sinks, sinks).WriteAsync(platformEvent));
        Assert.Empty(sinks.LogEvents);
        Assert.Empty(sinks.AuditEvents);
    }

    [Fact]
    public async Task AlreadyCancelledRequestWritesToNeitherDestination()
    {
        var sinks = new RecordingWriters();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            new PlatformEventWriter(sinks, sinks).WriteAsync(TestEvents.Audit(), new CancellationToken(true)));
        Assert.Empty(sinks.LogEvents);
        Assert.Empty(sinks.AuditEvents);
    }
}

internal sealed class RecordingWriters : ILogAnalyticsWriter, IAuditEventWriter
{
    public List<PlatformEvent> LogEvents { get; } = [];
    public List<AuditEvent> AuditEvents { get; } = [];
    public List<CancellationToken> Tokens { get; } = [];
    public bool FailLog { get; init; }
    public bool FailAudit { get; init; }

    public Task WriteAsync(PlatformEvent platformEvent, CancellationToken cancellationToken = default)
    {
        LogEvents.Add(platformEvent);
        Tokens.Add(cancellationToken);
        if (FailLog) throw new InvalidOperationException("LAW unavailable.");
        return Task.CompletedTask;
    }

    public Task WriteAsync(AuditEvent auditEvent, CancellationToken cancellationToken = default)
    {
        AuditEvents.Add(auditEvent);
        Tokens.Add(cancellationToken);
        if (FailAudit) throw new InvalidOperationException("SQL unavailable.");
        return Task.CompletedTask;
    }
}

internal static class TestEvents
{
    public static PlatformEvent Audit() => new()
    {
        EventId = Guid.NewGuid().ToString(),
        ApplicationName = "HRUC.Portal",
        ServiceName = "StaffRecruitment",
        OperationName = "SubmitRequest",
        EventType = EventType.AuditEvent,
        Outcome = "Success",
        IsAudit = true,
        Audit = new AuditDetails { UseCaseCode = "StaffRecruitment" }
    };
}
