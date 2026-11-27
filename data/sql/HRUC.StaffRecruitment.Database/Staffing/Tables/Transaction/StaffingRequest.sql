CREATE TABLE [staffing].[StaffingRequest]
(
    [StaffingRequestId]          BIGINT IDENTITY(1,1) NOT NULL,
    [LegacyRequestId]            INT NULL,

    [StatusId]                   INT NOT NULL,
    [RequesterPrincipalId]       INT NULL,

    [StaffCategoryId]            INT NULL,
    [PositionId]                 INT NOT NULL,
    [DepartmentId]               INT NULL,
    [ReasonId]                   INT NOT NULL,
    [CostCentreId]               INT NULL,
    [EstablishmentNumberId]      INT NULL,
    [EstablishmentNumber]        NVARCHAR(50) NULL,
    [RequirementTerm]            INT NULL,
    [JobTitle]                   NVARCHAR(200) NULL,
    [JobCount]                   INT
        CONSTRAINT [DF_StaffingRequest_JobCount] DEFAULT (1),   
    [OtherReason]                NVARCHAR(1000) NULL,
    [RequestNumber]              NVARCHAR(20) NULL,
    [HRUCCode]                   NVARCHAR(9) NULL,

    [RequestDate]                DATE NULL,
    [CandidateName]              NVARCHAR(200) NULL,
    [RequestDetails]             NVARCHAR(MAX) NULL,
    [EstablishmentNumberComment] NVARCHAR(1000) NULL,
    [EstimatedCost]              DECIMAL(18,2) NULL,
    [WeeklyHours]                DECIMAL(6,2) NULL,
    [StartDate]                  DATE NULL,
    [EndDate]                    DATE NULL,

    [ManagerName]                NVARCHAR(200) NULL,
    [AgencyName]                 NVARCHAR(200) NULL
        CONSTRAINT [DF_StaffingRequest_AgencyName] DEFAULT (N'Reed'),
    [IsUrgent]                   BIT NOT NULL
        CONSTRAINT [DF_StaffingRequest_IsUrgent] DEFAULT (0),
    [Comments]                   NVARCHAR(MAX) NULL,
    [IsRead]                     BIT NULL
        CONSTRAINT [DF_StaffingRequest_IsRead] DEFAULT (0),
    [AuthorisedBy]               NVARCHAR(200) NULL,
    [SubmittedUtc]               DATETIME2(3) NULL,
    [CreatedUtc]                 DATETIME2(3) NOT NULL
        CONSTRAINT [DF_StaffingRequest_CreatedUtc] DEFAULT (SYSUTCDATETIME()),
    [ModifiedUtc]                DATETIME2(3) NULL,

    [ExtensionFromDate]          DATE NULL,
    [ExtensionToDate]            DATE NULL,

    [ValidFrom] DATETIME2(7)
        GENERATED ALWAYS AS ROW START HIDDEN NOT NULL
        CONSTRAINT [DF_StaffingRequest_ValidFrom]
        DEFAULT SYSUTCDATETIME(),

    [ValidTo] DATETIME2(7)
        GENERATED ALWAYS AS ROW END HIDDEN NOT NULL
        CONSTRAINT [DF_StaffingRequest_ValidTo]
        DEFAULT CONVERT(
            DATETIME2(7),
            '9999-12-31 23:59:59.9999999'
        ),

    PERIOD FOR SYSTEM_TIME ([ValidFrom], [ValidTo]),

    CONSTRAINT [PK_StaffingRequest]
        PRIMARY KEY CLUSTERED ([StaffingRequestId]),

    CONSTRAINT [FK_StaffingRequest_Status]
        FOREIGN KEY ([StatusId])
        REFERENCES [staffing].[Status] ([StatusId]),

    CONSTRAINT [FK_StaffingRequest_RequesterPrincipal]
        FOREIGN KEY ([RequesterPrincipalId])
        REFERENCES [security].[SecurityPrincipal] ([SecurityPrincipalId]),

    CONSTRAINT [FK_StaffingRequest_StaffCategory]
        FOREIGN KEY ([StaffCategoryId])
        REFERENCES [staffing].[StaffCategory] ([StaffCategoryId]),

    CONSTRAINT [FK_StaffingRequest_Position]
        FOREIGN KEY ([PositionId])
        REFERENCES [staffing].[Position] ([PositionId]),

    CONSTRAINT [FK_StaffingRequest_Department]
        FOREIGN KEY ([DepartmentId])
        REFERENCES [staffing].[Department] ([DepartmentId]),

    CONSTRAINT [FK_StaffingRequest_Reason]
        FOREIGN KEY ([ReasonId])
        REFERENCES [staffing].[Reason] ([ReasonId]),

    CONSTRAINT [FK_StaffingRequest_EstablishmentNumber]
        FOREIGN KEY ([EstablishmentNumberId])
        REFERENCES [staffing].[EstablishmentNumber] ([EstablishmentNumberId]),

    CONSTRAINT [FK_StaffingRequest_CostCentre]
    FOREIGN KEY ([CostCentreId])
    REFERENCES [staffing].[CostCentre] ([CostCentreId]),

    CONSTRAINT [CK_StaffingRequest_WeeklyHours]
        CHECK ([WeeklyHours] IS NULL OR [WeeklyHours] >= 0),

    CONSTRAINT [CK_StaffingRequest_DateRange]
        CHECK (
            [StartDate] IS NULL
            OR [EndDate] IS NULL
            OR [EndDate] >= [StartDate]
        )
)
WITH
(
    SYSTEM_VERSIONING = ON
    (
        HISTORY_TABLE = [staffing].[StaffingRequestHistory],
        DATA_CONSISTENCY_CHECK = ON
    )
);
GO


-- New requests have no legacy ID; only supplied legacy IDs must be unique.
CREATE UNIQUE NONCLUSTERED INDEX [UX_StaffingRequest_LegacyRequestId]
    ON [staffing].[StaffingRequest] ([LegacyRequestId])
    WHERE [LegacyRequestId] IS NOT NULL;
GO

CREATE NONCLUSTERED INDEX [IX_StaffingRequest_StatusId]
    ON [staffing].[StaffingRequest] ([StatusId]);
GO

CREATE NONCLUSTERED INDEX [IX_StaffingRequest_RequesterPrincipalId]
    ON [staffing].[StaffingRequest] ([RequesterPrincipalId]);
GO

CREATE NONCLUSTERED INDEX [IX_StaffingRequest_PositionId]
    ON [staffing].[StaffingRequest] ([PositionId]);

GO

CREATE NONCLUSTERED INDEX [IX_StaffingRequest_CostCentreId]
    ON [staffing].[StaffingRequest] ([CostCentreId]);

GO
