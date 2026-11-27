CREATE TABLE [staffing].[Status]
(
    [StatusId]        INT IDENTITY(1,1) NOT NULL,
    [StatusCode]      VARCHAR(100) NOT NULL,
    [StatusName]      NVARCHAR(150) NOT NULL,
    [IsTerminal]      BIT NOT NULL
        CONSTRAINT [DF_Status_IsTerminal] DEFAULT (0),
    [IsActive]        BIT NOT NULL
        CONSTRAINT [DF_Status_IsActive] DEFAULT (1),
    [CreatedUtc]      DATETIME2(3) NOT NULL
        CONSTRAINT [DF_Status_CreatedUtc] DEFAULT (SYSUTCDATETIME()),
    [ModifiedUtc]     DATETIME2(3) NULL,

    CONSTRAINT [PK_Status]
        PRIMARY KEY CLUSTERED ([StatusId]),

    CONSTRAINT [UQ_Status_Code]
        UNIQUE ([StatusCode])
);
GO
