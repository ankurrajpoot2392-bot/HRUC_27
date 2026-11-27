CREATE TABLE [staffing].[TypeOfStaff]
(
    [TypeOfStaffId] TINYINT IDENTITY(1,1) NOT NULL,

    [TypeOfStaffCode] VARCHAR(30) NOT NULL,
    [TypeOfStaffName] NVARCHAR(100) NOT NULL,

    [IsActive] BIT NOT NULL
        CONSTRAINT [DF_TypeOfStaff_IsActive]
        DEFAULT (1),

    [CreatedUtc] DATETIME2(3) NOT NULL
        CONSTRAINT [DF_TypeOfStaff_CreatedUtc]
        DEFAULT (SYSUTCDATETIME()),

    [ModifiedUtc] DATETIME2(3) NULL,

    CONSTRAINT [PK_TypeOfStaff]
        PRIMARY KEY CLUSTERED ([TypeOfStaffId]),

    CONSTRAINT [UQ_TypeOfStaff_Code]
        UNIQUE ([TypeOfStaffCode])
);
GO