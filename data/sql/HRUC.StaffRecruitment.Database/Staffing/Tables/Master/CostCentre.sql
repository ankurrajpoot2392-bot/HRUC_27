CREATE TABLE [staffing].[CostCentre]
(
    [CostCentreId] INT IDENTITY(1,1) NOT NULL,

    [CostCentreCode] VARCHAR(50) NOT NULL,
    [CostCentreName] NVARCHAR(200) NULL,

    [IsActive] BIT NOT NULL
        CONSTRAINT [DF_CostCentre_IsActive]
        DEFAULT (1),

    [CreatedUtc] DATETIME2(3) NOT NULL
        CONSTRAINT [DF_CostCentre_CreatedUtc]
        DEFAULT (SYSUTCDATETIME()),

    [ModifiedUtc] DATETIME2(3) NULL,

    CONSTRAINT [PK_CostCentre]
        PRIMARY KEY CLUSTERED ([CostCentreId]),

    CONSTRAINT [UQ_CostCentre_Code]
        UNIQUE ([CostCentreCode])
);
GO