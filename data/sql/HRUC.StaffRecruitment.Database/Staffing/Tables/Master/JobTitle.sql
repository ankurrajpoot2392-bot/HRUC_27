CREATE TABLE [staffing].[JobTitle]
(
    [JobTitleId] INT IDENTITY(1,1) NOT NULL,

    [JobTitleName] NVARCHAR(300) NOT NULL,
    [Description] NVARCHAR(1000) NULL,

    [IsActive] BIT NOT NULL
        CONSTRAINT [DF_JobTitle_IsActive]
        DEFAULT (1),

    [CreatedUtc] DATETIME2(3) NOT NULL
        CONSTRAINT [DF_JobTitle_CreatedUtc]
        DEFAULT (SYSUTCDATETIME()),

    [ModifiedUtc] DATETIME2(3) NULL,

    CONSTRAINT [PK_JobTitle]
        PRIMARY KEY CLUSTERED ([JobTitleId]),

    CONSTRAINT [UQ_JobTitle_Name]
        UNIQUE ([JobTitleName])
);
GO