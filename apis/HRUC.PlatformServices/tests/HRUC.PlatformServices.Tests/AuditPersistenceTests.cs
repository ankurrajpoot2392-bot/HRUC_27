using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using HRUC.Audit.Persistence;
using HRUC.LoggingAndAudit.Models;
using HRUC.LoggingAndAudit.Services;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace HRUC.PlatformServices.Tests;

public sealed class AuditPersistenceTests
{
    [Fact]
    public void SqlServerModelMatchesAuditTableContract()
    {
        using var context = new AuditDbContext(new DbContextOptionsBuilder<AuditDbContext>()
            .UseSqlServer("Server=unused;Database=Audit;Integrated Security=true").Options);
        var entity = context.Model.FindEntityType(typeof(AuditEvent))!;
        Assert.Equal("audit", entity.GetSchema());
        Assert.Equal("AuditEvent", entity.GetTableName());
        Assert.Equal("AuditEventId", Assert.Single(entity.FindPrimaryKey()!.Properties).Name);
        Assert.Contains(entity.GetKeys(), key => key.GetName() == "UQ_AuditEvent_EventId" &&
            Assert.Single(key.Properties).Name == "EventId");
        Assert.Equal("SYSUTCDATETIME()", entity.FindProperty("CreatedUtc")!.GetDefaultValueSql());
        Assert.Equal("datetime2(7)", entity.FindProperty("OccurredUtc")!.GetColumnType());
        Assert.Equal("NEWSEQUENTIALID()", entity.FindProperty("EventId")!.GetDefaultValueSql());
        Assert.Equal("nvarchar(max)", entity.FindProperty("PropertiesJson")!.GetColumnType());

        foreach (var property in typeof(AuditEvent).GetProperties())
        {
            var maxLength = property.GetCustomAttributes(typeof(MaxLengthAttribute), false)
                .Cast<MaxLengthAttribute>().SingleOrDefault();
            if (maxLength is not null)
                Assert.Equal(maxLength.Length, entity.FindProperty(property.Name)!.GetMaxLength());
        }
    }

    [Fact]
    public async Task WriterPersistsMappedFieldsAndUsesDatabaseCreatedTimestamp()
    {
        await using var database = await TestDatabase.CreateAsync();
        var source = TestEvents.Audit();
        source.Audit!.Changes = JsonSerializer.SerializeToElement(new { before = "Draft", after = "Submitted" });
        var auditEvent = AuditEventMapper.Map(source);
        var writer = new EfAuditEventWriter(database, NullLogger<EfAuditEventWriter>.Instance);
        await writer.WriteAsync(auditEvent);

        await using var verification = await database.CreateDbContextAsync();
        var stored = await verification.AuditEvents.SingleAsync();
        Assert.True(stored.AuditEventId > 0);
        Assert.Equal(auditEvent.EventId, stored.EventId);
        Assert.Equal("StaffRecruitment", stored.UseCaseCode);
        Assert.Equal(source.ApplicationName, stored.ApplicationCode);
        Assert.Equal(source.TimeGenerated, stored.OccurredUtc);
        Assert.NotEqual(default, stored.CreatedUtc);
        Assert.Equal(auditEvent.ChangesJson, stored.ChangesJson);
    }

    [Fact]
    public async Task RepeatedEventIdDoesNotInsertAnotherRowOrOverwriteOriginal()
    {
        await using var database = await TestDatabase.CreateAsync();
        var source = TestEvents.Audit();
        var writer = new EfAuditEventWriter(database, NullLogger<EfAuditEventWriter>.Instance);
        await writer.WriteAsync(AuditEventMapper.Map(source));
        source.Message = "Retry must not overwrite the original.";
        await writer.WriteAsync(AuditEventMapper.Map(source));

        await using var verification = await database.CreateDbContextAsync();
        Assert.Equal(1, await verification.AuditEvents.CountAsync());
        Assert.Equal("", (await verification.AuditEvents.SingleAsync()).Description);
        Assert.Equal(3, database.ContextsCreated);
    }

    private sealed class TestDatabase(SqliteConnection connection, DbContextOptions<AuditDbContext> options)
        : IDbContextFactory<AuditDbContext>, IAsyncDisposable
    {
        public int ContextsCreated { get; private set; }

        public static async Task<TestDatabase> CreateAsync()
        {
            var connection = new SqliteConnection("Data Source=:memory:");
            await connection.OpenAsync();
            connection.CreateFunction("SYSUTCDATETIME", () => DateTime.UtcNow.ToString("O"));
            connection.CreateFunction("NEWSEQUENTIALID", () => Guid.NewGuid().ToString());
            connection.CreateFunction<string?, int>("ISJSON", value =>
            {
                try { using var document = JsonDocument.Parse(value!); return 1; }
                catch (JsonException) { return 0; }
            });
            var options = new DbContextOptionsBuilder<AuditDbContext>().UseSqlite(connection).Options;
            using var context = new AuditDbContext(options);
            // SQLite cannot parse SQL Server's NVARCHAR(MAX). Adapt only the test DDL;
            // the production model is separately verified using the SQL Server provider.
            var createScript = context.Database.GenerateCreateScript()
                .Replace("nvarchar(max)", "TEXT", StringComparison.OrdinalIgnoreCase);
            await context.Database.ExecuteSqlRawAsync(createScript);
            return new TestDatabase(connection, options);
        }

        public AuditDbContext CreateDbContext()
        {
            ContextsCreated++;
            return new AuditDbContext(options);
        }

        public Task<AuditDbContext> CreateDbContextAsync(CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            return Task.FromResult(CreateDbContext());
        }

        public ValueTask DisposeAsync() => connection.DisposeAsync();
    }
}
