CREATE TABLE [security].[Role]
(
    [RoleId]          INT IDENTITY(1,1) NOT NULL,
    [RoleCode]        VARCHAR(100) NOT NULL,
    [RoleName]        NVARCHAR(200) NOT NULL,
    [UseCaseCode]     VARCHAR(100) NULL,
    [Description]     NVARCHAR(500) NULL,
    [IsActive]        BIT NOT NULL
        CONSTRAINT [DF_Role_IsActive] DEFAULT (1),
    [CreatedUtc]      DATETIME2(3) NOT NULL
        CONSTRAINT [DF_Role_CreatedUtc] DEFAULT (SYSUTCDATETIME()),
    [ModifiedUtc]     DATETIME2(3) NULL,

    CONSTRAINT [PK_Role]
        PRIMARY KEY CLUSTERED ([RoleId]),

    CONSTRAINT [UQ_Role_RoleCode]
        UNIQUE ([RoleCode])
);
GO
