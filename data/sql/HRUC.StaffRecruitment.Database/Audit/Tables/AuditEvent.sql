CREATE TABLE [audit].[AuditEvent]
(
    [AuditEventId] BIGINT IDENTITY(1,1) NOT NULL,

    -- Unique identifier for this audit event
    [EventId] UNIQUEIDENTIFIER NOT NULL
        CONSTRAINT [DF_AuditEvent_EventId]
        DEFAULT NEWSEQUENTIALID(),

    -- Used to link events belonging to the same transaction / workflow
    [CorrelationId] UNIQUEIDENTIFIER NULL,

    -- Optional parent event where an action was caused by another event
    [ParentEventId] UNIQUEIDENTIFIER NULL,

    -- Identifies the use case producing the audit record
    [UseCaseCode] NVARCHAR(100) NOT NULL,

    -- Application / service information
    [ApplicationCode] NVARCHAR(100) NOT NULL,
    [ServiceName] NVARCHAR(150) NOT NULL,
    [Component] NVARCHAR(150) NULL,

    -- Event information
    [EventType] NVARCHAR(150) NOT NULL,
    [Action] NVARCHAR(100) NOT NULL,
    [Description] NVARCHAR(1000) NULL,

    -- Business entity being acted upon
    [EntityType] NVARCHAR(100) NULL,
    [EntityId] NVARCHAR(200) NULL,

    -- Workflow status supplied by calling API
    [PreviousStatus] NVARCHAR(100) NULL,
    [NewStatus] NVARCHAR(100) NULL,

    -- Actor
    [ActorObjectId] NVARCHAR(100) NULL,
    [ActorEmail] NVARCHAR(320) NULL,
    [ActorDisplayName] NVARCHAR(250) NULL,
    [ActorType] NVARCHAR(50) NULL,
    [ActorRole] NVARCHAR(100) NULL,

    -- Where/how action took place
    [ActionSource] NVARCHAR(100) NULL,
    [Channel] NVARCHAR(50) NULL,

    -- Result of action
    [Outcome] NVARCHAR(50) NOT NULL,
    [HttpStatusCode] INT NULL,

    -- Notification information
    [NotificationId] NVARCHAR(200) NULL,
    [NotificationType] NVARCHAR(100) NULL,

    -- System interaction
    [SourceSystem] NVARCHAR(100) NULL,
    [TargetSystem] NVARCHAR(100) NULL,

    -- Future extensibility
    [PropertiesJson] NVARCHAR(MAX) NULL,

    -- Optional before/after changes
    [ChangesJson] NVARCHAR(MAX) NULL,

    -- Failure information
    [ErrorCode] NVARCHAR(100) NULL,
    [ErrorMessage] NVARCHAR(2000) NULL,

    -- Distributed tracing
    [TraceId] NVARCHAR(100) NULL,
    [RequestId] NVARCHAR(100) NULL,

    -- When action actually occurred
    [OccurredUtc] DATETIME2(7) NOT NULL
        CONSTRAINT [DF_AuditEvent_OccurredUtc]
        DEFAULT SYSUTCDATETIME(),

    -- When audit record was written
    [CreatedUtc] DATETIME2(7) NOT NULL
        CONSTRAINT [DF_AuditEvent_CreatedUtc]
        DEFAULT SYSUTCDATETIME(),

    CONSTRAINT [PK_AuditEvent]
        PRIMARY KEY CLUSTERED ([AuditEventId]),

    CONSTRAINT [UQ_AuditEvent_EventId]
        UNIQUE ([EventId]),

    CONSTRAINT [CK_AuditEvent_PropertiesJson]
        CHECK
        (
            [PropertiesJson] IS NULL
            OR ISJSON([PropertiesJson]) = 1
        ),

    CONSTRAINT [CK_AuditEvent_ChangesJson]
        CHECK
        (
            [ChangesJson] IS NULL
            OR ISJSON([ChangesJson]) = 1
        )
);
GO

CREATE INDEX [IX_AuditEvent_UseCase]
ON [audit].[AuditEvent]
(
    [UseCaseCode],
    [OccurredUtc] DESC
);
GO


CREATE INDEX [IX_AuditEvent_Entity]
ON [audit].[AuditEvent]
(
    [UseCaseCode],
    [EntityType],
    [EntityId],
    [OccurredUtc] DESC
);
GO


CREATE INDEX [IX_AuditEvent_Actor]
ON [audit].[AuditEvent]
(
    [ActorObjectId],
    [OccurredUtc] DESC
);
GO


CREATE INDEX [IX_AuditEvent_CorrelationId]
ON [audit].[AuditEvent]
(
    [CorrelationId]
)
WHERE [CorrelationId] IS NOT NULL;
GO


CREATE INDEX [IX_AuditEvent_EventType]
ON [audit].[AuditEvent]
(
    [EventType],
    [OccurredUtc] DESC
);
GO