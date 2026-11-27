CREATE TABLE [staffing].[Position]
(
    [PositionId]       INT IDENTITY(1,1) NOT NULL,
    [PositionCode]     VARCHAR(100) NOT NULL,
    [PositionName]     NVARCHAR(200) NOT NULL,
    [InternalRateMin]  DECIMAL(18, 2) NULL,
    [InternalRateMax]  DECIMAL(18, 2) NULL,
    [InternalRateUnit] VARCHAR(50) NULL,
    [ExternalRateMin]  DECIMAL(18, 2) NULL, 
    [ExternalRateMax]  DECIMAL(18, 2) NULL,
    [ExternalRateUnit] VARCHAR(50) NULL,
    [JobGroup]         VARCHAR(100) NULL,
    [StaffCategoryId]  INT NULL,
    [IsActive]         BIT NOT NULL
        CONSTRAINT [DF_Position_IsActive] DEFAULT (1),
    [CreatedUtc]       DATETIME2(3) NOT NULL
        CONSTRAINT [DF_Position_CreatedUtc] DEFAULT (SYSUTCDATETIME()),
    [ModifiedUtc]      DATETIME2(3) NULL,

    CONSTRAINT [PK_Position]
        PRIMARY KEY CLUSTERED ([PositionId]),

    CONSTRAINT [UQ_Position_Code]
        UNIQUE ([PositionCode]),

    CONSTRAINT [FK_Position_StaffCategory]
        FOREIGN KEY ([StaffCategoryId])
        REFERENCES [staffing].[StaffCategory] ([StaffCategoryId]),
    
    CONSTRAINT CK_Position_JobGroup
        CHECK (JobGroup IN ('Academic', 'Corporate Services', 'SEND / Pastoral', 'Senior''s and Interims', NULL))
    
);
GO

CREATE NONCLUSTERED INDEX [IX_Position_StaffCategoryId]
    ON [staffing].[Position] ([StaffCategoryId]);
GO
