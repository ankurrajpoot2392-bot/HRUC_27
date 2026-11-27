CREATE TABLE [staffing].[StaffCategory]
(
    [StaffCategoryId]   INT IDENTITY(1,1) NOT NULL,
    [StaffCategoryCode] VARCHAR(50) NOT NULL,
    [StaffCategoryName] NVARCHAR(150) NOT NULL,
    [IsActive]          BIT NOT NULL
        CONSTRAINT [DF_StaffCategory_IsActive] DEFAULT (1),
    [CreatedUtc]        DATETIME2(3) NOT NULL
        CONSTRAINT [DF_StaffCategory_CreatedUtc] DEFAULT (SYSUTCDATETIME()),
    [ModifiedUtc]       DATETIME2(3) NULL,

    CONSTRAINT [PK_StaffCategory]
        PRIMARY KEY CLUSTERED ([StaffCategoryId]),

    CONSTRAINT [UQ_StaffCategory_Code]
        UNIQUE ([StaffCategoryCode])
);
GO
