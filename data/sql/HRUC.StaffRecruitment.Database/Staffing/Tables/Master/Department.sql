CREATE TABLE [staffing].[Department]
(
    [DepartmentId]    INT IDENTITY(1,1) NOT NULL,
    [DepartmentCode]  VARCHAR(100) NOT NULL,
    [DepartmentName]  NVARCHAR(200) NOT NULL,
    [IsActive]        BIT NOT NULL
        CONSTRAINT [DF_Department_IsActive] DEFAULT (1),
    [CreatedUtc]      DATETIME2(3) NOT NULL
        CONSTRAINT [DF_Department_CreatedUtc] DEFAULT (SYSUTCDATETIME()),
    [ModifiedUtc]     DATETIME2(3) NULL,

    CONSTRAINT [PK_Department]
        PRIMARY KEY CLUSTERED ([DepartmentId]),

    CONSTRAINT [UQ_Department_Code]
        UNIQUE ([DepartmentCode])
);
GO
