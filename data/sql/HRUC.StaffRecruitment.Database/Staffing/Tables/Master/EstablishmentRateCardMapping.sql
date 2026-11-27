CREATE TABLE [staffing].[EstablishmentRateCardMapping]
(
    [EstablishmentRateCardMappingId]
        INT IDENTITY(1,1) NOT NULL,

    [EstablishmentNumberId] INT NOT NULL,
    [PositionId] INT NULL,

    [NeedsReview] BIT NOT NULL
        CONSTRAINT [DF_EstablishmentRateCardMapping_NeedsReview]
        DEFAULT (0),

    [MappingRemarks] NVARCHAR(MAX) NULL,
    [SourceVersion] VARCHAR(30) NULL,
    [SourceRows] NVARCHAR(100) NULL,

    [CreatedUtc] DATETIME2(3) NOT NULL
        CONSTRAINT [DF_EstablishmentRateCardMapping_CreatedUtc]
        DEFAULT (SYSUTCDATETIME()),

    [ModifiedUtc] DATETIME2(3) NULL,

    [ValidFrom] DATETIME2(7)
        GENERATED ALWAYS AS ROW START HIDDEN NOT NULL
        CONSTRAINT [DF_EstablishmentRateCardMapping_ValidFrom]
        DEFAULT SYSUTCDATETIME(),

    [ValidTo] DATETIME2(7)
        GENERATED ALWAYS AS ROW END HIDDEN NOT NULL
        CONSTRAINT [DF_EstablishmentRateCardMapping_ValidTo]
        DEFAULT CONVERT(
            DATETIME2(7),
            '9999-12-31 23:59:59.9999999'
        ),

    PERIOD FOR SYSTEM_TIME ([ValidFrom], [ValidTo]),

    CONSTRAINT [PK_EstablishmentRateCardMapping]
        PRIMARY KEY CLUSTERED
        ([EstablishmentRateCardMappingId]),

    CONSTRAINT [FK_EstablishmentRateCardMapping_EstablishmentNumber]
        FOREIGN KEY ([EstablishmentNumberId])
        REFERENCES [staffing].[EstablishmentNumber]
            ([EstablishmentNumberId]),

    CONSTRAINT [FK_EstablishmentRateCardMapping_Position]
        FOREIGN KEY ([PositionId])
        REFERENCES [staffing].[Position] ([PositionId])
)
WITH
(
    SYSTEM_VERSIONING = ON
    (
        HISTORY_TABLE =
            [staffing].[EstablishmentRateCardMappingHistory],
        DATA_CONSISTENCY_CHECK = ON
    )
);
GO

CREATE UNIQUE NONCLUSTERED INDEX
    [UX_EstablishmentRateCardMapping_EstablishmentNumberId]
    ON [staffing].[EstablishmentRateCardMapping]
        ([EstablishmentNumberId]);
GO

CREATE NONCLUSTERED INDEX
    [IX_EstablishmentRateCardMapping_PositionId]
    ON [staffing].[EstablishmentRateCardMapping]
        ([PositionId]);
GO