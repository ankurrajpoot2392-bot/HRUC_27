CREATE TABLE [staffing].[Location]
(
    [LocationId]    INT IDENTITY(1,1) NOT NULL,
    [LocationCode]  INT NOT NULL,
    [LocationName]  NVARCHAR(100) NULL,
    [IsActive]        BIT NOT NULL
        CONSTRAINT [DF_Location_IsActive] DEFAULT (1),
    [CreatedUtc]      DATETIME2(3) NOT NULL
        CONSTRAINT [DF_Location_CreatedUtc] DEFAULT (SYSUTCDATETIME()),
    [ModifiedUtc]     DATETIME2(3) NULL,

    CONSTRAINT [PK_Location]
        PRIMARY KEY CLUSTERED ([LocationId]),

    CONSTRAINT [UQ_Location_Code]
        UNIQUE ([LocationCode])
);
GO
