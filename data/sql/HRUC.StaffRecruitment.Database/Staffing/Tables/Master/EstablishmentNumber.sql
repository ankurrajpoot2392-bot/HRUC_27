CREATE TABLE [staffing].[EstablishmentNumber]
(
    [EstablishmentNumberId] INT IDENTITY(1,1) NOT NULL,

    [EstablishmentNumber] NVARCHAR(50) NOT NULL,

    -- Legacy reference retained for upgrades. JobTitle belongs to this establishment.
    [JobTitleId] INT NULL,

    [TypeOfStaffId] TINYINT NOT NULL,

    [LocationDepartmentCostCentreId] INT NULL,

    -- Additive source-of-truth fields. Do not replace the legacy FK until consumers migrate.
    [CivicaDepartmentCode] VARCHAR(100) NULL,
    [SourceCostCentreLocation] VARCHAR(50) NULL,

    [AccountCode] NVARCHAR(50) NULL,

    [Description] NVARCHAR(500) NULL,

    [InternalRate] DECIMAL(18, 4) NULL,
    [InternalRateUnit] INT NULL,
    [ExternalRate] DECIMAL(18, 4) NULL,
    [ExternalRateUnit] INT NULL,

    [IsActive] BIT NOT NULL
        CONSTRAINT [DF_EstablishmentNumber_IsActive]
        DEFAULT (1),

    [CreatedUtc] DATETIME2(3) NOT NULL
        CONSTRAINT [DF_EstablishmentNumber_CreatedUtc]
        DEFAULT (SYSUTCDATETIME()),

    [ModifiedUtc] DATETIME2(3) NULL,

    [JobTitle] NVARCHAR(300) NOT NULL
        CONSTRAINT [DF_EstablishmentNumber_JobTitle] DEFAULT (N'NA'),

    CONSTRAINT [PK_EstablishmentNumber]
        PRIMARY KEY CLUSTERED ([EstablishmentNumberId]),

    CONSTRAINT [UQ_EstablishmentNumber_Number]
        UNIQUE ([EstablishmentNumber]),

    CONSTRAINT [CK_EstablishmentNumber_JobTitle]
        CHECK (LEN(LTRIM(RTRIM([JobTitle]))) > 0),

    CONSTRAINT [FK_EstablishmentNumber_JobTitle]
        FOREIGN KEY ([JobTitleId])
        REFERENCES [staffing].[JobTitle] ([JobTitleId]),

    CONSTRAINT [FK_EstablishmentNumber_TypeOfStaff]
        FOREIGN KEY ([TypeOfStaffId])
        REFERENCES [staffing].[TypeOfStaff] ([TypeOfStaffId]),

    CONSTRAINT [FK_EstablishmentNumber_LDCC]
        FOREIGN KEY ([LocationDepartmentCostCentreId])
        REFERENCES [staffing].[LocationDepartmentCostCentre]
            ([LocationDepartmentCostCentreId])
);
GO
