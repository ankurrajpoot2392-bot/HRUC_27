CREATE TABLE [security].[Permission]
(
    [PermissionId]    INT IDENTITY(1,1) NOT NULL,
    [PermissionCode]  VARCHAR(150) NOT NULL,
    [Description]     NVARCHAR(500) NULL,
    [IsActive]        BIT NOT NULL
        CONSTRAINT [DF_Permission_IsActive] DEFAULT (1),
    [CreatedUtc]      DATETIME2(3) NOT NULL
        CONSTRAINT [DF_Permission_CreatedUtc] DEFAULT (SYSUTCDATETIME()),
    [ModifiedUtc]     DATETIME2(3) NULL,

    CONSTRAINT [PK_Permission]
        PRIMARY KEY CLUSTERED ([PermissionId]),

    CONSTRAINT [UQ_Permission_PermissionCode]
        UNIQUE ([PermissionCode])
);
GO
