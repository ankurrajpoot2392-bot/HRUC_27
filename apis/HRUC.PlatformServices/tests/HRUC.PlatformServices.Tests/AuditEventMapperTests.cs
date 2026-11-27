using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using HRUC.LoggingAndAudit.Services;
using Xunit;

namespace HRUC.PlatformServices.Tests;

public sealed class AuditEventMapperTests
{
    [Fact]
    public void MapsLegacyFieldsAndAdditionalAuditDetails()
    {
        var source = TestEvents.Audit();
        source.CorrelationId = Guid.NewGuid().ToString();
        source.ParentEventId = Guid.NewGuid().ToString();
        source.SubjectType = "StaffingRequest";
        source.SubjectId = "123";
        source.ActorId = "actor-object-id";
        source.StatusCode = 200;
        source.Message = "Request submitted.";
        source.Properties = new() { ["costCentre"] = "Finance" };
        source.Audit!.ActorEmail = "actor@example.org";
        source.Audit.PreviousStatus = "Draft";
        source.Audit.NewStatus = "Submitted";
        source.Audit.Changes = JsonSerializer.SerializeToElement(new { status = new { before = "Draft", after = "Submitted" } });

        var audit = AuditEventMapper.Map(source);
        Assert.Equal(Guid.Parse(source.EventId), audit.EventId);
        Assert.Equal(Guid.Parse(source.CorrelationId), audit.CorrelationId);
        Assert.Equal(Guid.Parse(source.ParentEventId), audit.ParentEventId);
        Assert.Equal(source.ApplicationName, audit.ApplicationCode);
        Assert.Equal(source.OperationName, audit.Action);
        Assert.Equal("AuditEvent", audit.EventType);
        Assert.Equal(source.SubjectType, audit.EntityType);
        Assert.Equal(source.SubjectId, audit.EntityId);
        Assert.Equal(source.ActorId, audit.ActorObjectId);
        Assert.Equal(source.StatusCode, audit.HttpStatusCode);
        Assert.Equal(source.Message, audit.Description);
        Assert.Equal(source.TimeGenerated, audit.OccurredUtc);
        Assert.Equal(default, audit.CreatedUtc);
        Assert.Equal(source.Audit.ActorEmail, audit.ActorEmail);
        Assert.Equal("Draft", audit.PreviousStatus);
        Assert.Equal("Submitted", audit.NewStatus);
        using var properties = JsonDocument.Parse(audit.PropertiesJson!);
        Assert.Equal("Finance", properties.RootElement.GetProperty("costCentre").GetString());
        using var changes = JsonDocument.Parse(audit.ChangesJson!);
        Assert.Equal("Submitted", changes.RootElement.GetProperty("status").GetProperty("after").GetString());
    }

    [Fact]
    public void ExplicitAuditApplicationCodeAndActionOverrideLegacyFields()
    {
        var source = TestEvents.Audit();
        source.Audit!.ApplicationCode = "Portal";
        source.Audit.Action = "Submit";
        var audit = AuditEventMapper.Map(source);
        Assert.Equal("Portal", audit.ApplicationCode);
        Assert.Equal("Submit", audit.Action);
    }

    [Theory]
    [InlineData("EventId")]
    [InlineData("CorrelationId")]
    [InlineData("ParentEventId")]
    public void RejectsInvalidGuidFields(string field)
    {
        var source = TestEvents.Audit();
        source.GetType().GetProperty(field)!.SetValue(source, "not-a-guid");
        Assert.Throws<ValidationException>(() => AuditEventMapper.Map(source));
    }

    [Theory]
    [InlineData("ApplicationName", 101)]
    [InlineData("ServiceName", 151)]
    [InlineData("OperationName", 101)]
    [InlineData("Message", 1001)]
    [InlineData("Outcome", 51)]
    public void RejectsFieldsThatExceedDatabaseLimits(string field, int length)
    {
        var source = TestEvents.Audit();
        source.GetType().GetProperty(field)!.SetValue(source, new string('x', length));
        Assert.Throws<ValidationException>(() => AuditEventMapper.Map(source));
    }

    [Theory]
    [InlineData("ApplicationName")]
    [InlineData("ServiceName")]
    [InlineData("OperationName")]
    [InlineData("Outcome")]
    public void RejectsMissingRequiredFields(string field)
    {
        var source = TestEvents.Audit();
        source.GetType().GetProperty(field)!.SetValue(source, " ");
        Assert.Throws<ValidationException>(() => AuditEventMapper.Map(source));
    }

    [Fact]
    public void RejectsMissingUseCaseCode()
    {
        var source = TestEvents.Audit();
        source.Audit!.UseCaseCode = "";
        Assert.Throws<ValidationException>(() => AuditEventMapper.Map(source));
    }

    [Fact]
    public void RejectsScalarChangesJson()
    {
        var source = TestEvents.Audit();
        source.Audit!.Changes = JsonSerializer.SerializeToElement("not a changes object");
        Assert.Throws<ValidationException>(() => AuditEventMapper.Map(source));
    }

    [Fact]
    public void RejectsTimestampWithoutUtcTimezone()
    {
        var source = TestEvents.Audit();
        source.TimeGenerated = DateTime.SpecifyKind(source.TimeGenerated, DateTimeKind.Unspecified);
        Assert.Throws<ValidationException>(() => AuditEventMapper.Map(source));
    }

    [Fact]
    public void RejectsUndefinedEventType()
    {
        var source = TestEvents.Audit();
        source.EventType = (EventType)999;
        Assert.Throws<ValidationException>(() => AuditEventMapper.Map(source));
    }
}
