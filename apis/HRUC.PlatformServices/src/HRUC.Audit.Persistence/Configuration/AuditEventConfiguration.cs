using HRUC.LoggingAndAudit.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HRUC.Audit.Persistence.Configuration;

internal sealed class AuditEventConfiguration : IEntityTypeConfiguration<AuditEvent>
{
    public void Configure(EntityTypeBuilder<AuditEvent> builder)
    {
        builder.ToTable("AuditEvent", "audit", table =>
        {
            table.HasCheckConstraint("CK_AuditEvent_PropertiesJson",
                "[PropertiesJson] IS NULL OR ISJSON([PropertiesJson]) = 1");
            table.HasCheckConstraint("CK_AuditEvent_ChangesJson",
                "[ChangesJson] IS NULL OR ISJSON([ChangesJson]) = 1");
        });

        // Required fields and all NVARCHAR lengths are defined on the domain model.
        builder.HasKey(entity => entity.AuditEventId).HasName("PK_AuditEvent").IsClustered();
        builder.Property(entity => entity.AuditEventId).UseIdentityColumn();
        builder.HasAlternateKey(entity => entity.EventId).HasName("UQ_AuditEvent_EventId");
        builder.Property(entity => entity.EventId)
            .HasDefaultValueSql("NEWSEQUENTIALID()", "DF_AuditEvent_EventId");
        builder.Property(entity => entity.OccurredUtc).HasColumnType("datetime2(7)")
            .HasDefaultValueSql("SYSUTCDATETIME()", "DF_AuditEvent_OccurredUtc");
        builder.Property(entity => entity.CreatedUtc).HasColumnType("datetime2(7)")
            .HasDefaultValueSql("SYSUTCDATETIME()", "DF_AuditEvent_CreatedUtc");
        builder.Property(entity => entity.PropertiesJson).HasColumnType("nvarchar(max)");
        builder.Property(entity => entity.ChangesJson).HasColumnType("nvarchar(max)");

        builder.HasIndex(entity => new { entity.UseCaseCode, entity.OccurredUtc })
            .IsDescending(false, true).HasDatabaseName("IX_AuditEvent_UseCase");
        builder.HasIndex(entity => new { entity.UseCaseCode, entity.EntityType, entity.EntityId, entity.OccurredUtc })
            .IsDescending(false, false, false, true).HasDatabaseName("IX_AuditEvent_Entity");
        builder.HasIndex(entity => new { entity.ActorObjectId, entity.OccurredUtc })
            .IsDescending(false, true).HasDatabaseName("IX_AuditEvent_Actor");
        builder.HasIndex(entity => entity.CorrelationId).HasFilter("[CorrelationId] IS NOT NULL")
            .HasDatabaseName("IX_AuditEvent_CorrelationId");
        builder.HasIndex(entity => new { entity.EventType, entity.OccurredUtc })
            .IsDescending(false, true).HasDatabaseName("IX_AuditEvent_EventType");
    }
}
