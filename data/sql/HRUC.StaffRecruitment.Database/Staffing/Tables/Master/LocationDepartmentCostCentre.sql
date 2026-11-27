CREATE TABLE [staffing].[LocationDepartmentCostCentre]
(
    [LocationDepartmentCostCentreId] INT IDENTITY(1,1) NOT NULL,
    [LocationId] INT NOT NULL,
    [DepartmentId] INT NOT NULL,
    [CostCentreId] INT NOT NULL,

    [CreatedUtc] DATETIME2(3) NOT NULL
        CONSTRAINT [DF_LDCC_CreatedUtc]
        DEFAULT SYSUTCDATETIME(),

    [ModifiedUtc] DATETIME2(3) NULL,

    CONSTRAINT [PK_LocationDepartmentCostCentre]
        PRIMARY KEY CLUSTERED ([LocationDepartmentCostCentreId]),

    CONSTRAINT [FK_LDCC_Location]
        FOREIGN KEY ([LocationId])
        REFERENCES [staffing].[Location] ([LocationId]),

    CONSTRAINT [FK_LDCC_Department]
        FOREIGN KEY ([DepartmentId])
        REFERENCES [staffing].[Department] ([DepartmentId]),

    CONSTRAINT [FK_LDCC_CostCentre]
        FOREIGN KEY ([CostCentreId])
        REFERENCES [staffing].[CostCentre] ([CostCentreId]),

    CONSTRAINT [UQ_LDCC]
        UNIQUE ([LocationId], [DepartmentId], [CostCentreId])
);
GO