CREATE TABLE [staffing].[PositionRate]
(
    [PositionRateId] INT IDENTITY(1,1) NOT NULL,
    [PositionId] INT NOT NULL,

    -- Internal rates
    [InternalRateMin] DECIMAL(18,2) NULL,
    [InternalRateMax] DECIMAL(18,2) NULL,
    [InternalRateUnit] VARCHAR(20) NULL,

    -- External rates
    [ExternalRateMin] DECIMAL(18,2) NULL,
    [ExternalRateMax] DECIMAL(18,2) NULL,
    [ExternalRateUnit] VARCHAR(20) NULL,

    [InternalRatesAreProvisional] BIT NOT NULL
        CONSTRAINT [DF_PositionRate_InternalRatesAreProvisional]
        DEFAULT (1),

    [ExternalRatesAreProvisional] BIT NOT NULL
        CONSTRAINT [DF_PositionRate_ExternalRatesAreProvisional]
        DEFAULT (1),

    [CreatedUtc] DATETIME2(3) NOT NULL
        CONSTRAINT [DF_PositionRate_CreatedUtc]
        DEFAULT (SYSUTCDATETIME()),

    [ModifiedUtc] DATETIME2(3) NULL,

    [ValidFrom] DATETIME2(7)
        GENERATED ALWAYS AS ROW START HIDDEN NOT NULL
        CONSTRAINT [DF_PositionRate_ValidFrom]
        DEFAULT SYSUTCDATETIME(),

    [ValidTo] DATETIME2(7)
        GENERATED ALWAYS AS ROW END HIDDEN NOT NULL
        CONSTRAINT [DF_PositionRate_ValidTo]
        DEFAULT CONVERT(
            DATETIME2(7),
            '9999-12-31 23:59:59.9999999'
        ),

    PERIOD FOR SYSTEM_TIME ([ValidFrom], [ValidTo]),

    CONSTRAINT [PK_PositionRate]
        PRIMARY KEY CLUSTERED ([PositionRateId]),

    CONSTRAINT [FK_PositionRate_Position]
        FOREIGN KEY ([PositionId])
        REFERENCES [staffing].[Position] ([PositionId]),

    CONSTRAINT [CK_PositionRate_InternalRateRange]
        CHECK
        (
            (
                [InternalRateMin] IS NULL
                AND [InternalRateMax] IS NULL
                AND [InternalRateUnit] IS NULL
            )
            OR
            (
                [InternalRateMin] IS NOT NULL
                AND [InternalRateMax] IS NOT NULL
                AND [InternalRateUnit] IS NOT NULL
                AND [InternalRateMin] >= 0
                AND [InternalRateMax] >= [InternalRateMin]
            )
        ),

    CONSTRAINT [CK_PositionRate_ExternalRateRange]
        CHECK
        (
            (
                [ExternalRateMin] IS NULL
                AND [ExternalRateMax] IS NULL
                AND [ExternalRateUnit] IS NULL
            )
            OR
            (
                [ExternalRateMin] IS NOT NULL
                AND [ExternalRateMax] IS NOT NULL
                AND [ExternalRateUnit] IS NOT NULL
                AND [ExternalRateMin] >= 0
                AND [ExternalRateMax] >= [ExternalRateMin]
            )
        ),

    CONSTRAINT [CK_PositionRate_InternalRateUnit]
        CHECK ([InternalRateUnit] IN ('Hourly', 'Daily')),

    CONSTRAINT [CK_PositionRate_ExternalRateUnit]
        CHECK ([ExternalRateUnit] IN ('Hourly', 'Daily'))
)
WITH
(
    SYSTEM_VERSIONING = ON
    (
        HISTORY_TABLE = [staffing].[PositionRateHistory],
        DATA_CONSISTENCY_CHECK = ON
    )
);
GO

CREATE UNIQUE NONCLUSTERED INDEX [UX_PositionRate_PositionId]
    ON [staffing].[PositionRate] ([PositionId]);
GO