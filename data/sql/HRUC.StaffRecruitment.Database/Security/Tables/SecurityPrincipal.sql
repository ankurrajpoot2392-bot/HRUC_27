CREATE TABLE [security].[SecurityPrincipal]
(
    [SecurityPrincipalId] INT IDENTITY(1,1) NOT NULL,
    [PrincipalType]       VARCHAR(30) NOT NULL,
    [PrincipalName]       NVARCHAR(320) NOT NULL,
    [DisplayName]         NVARCHAR(200) NOT NULL,
    [ExternalObjectId]    UNIQUEIDENTIFIER NULL,
    [IsActive]            BIT NOT NULL
        CONSTRAINT [DF_SecurityPrincipal_IsActive] DEFAULT (1),
    [CreatedUtc]          DATETIME2(3) NOT NULL
        CONSTRAINT [DF_SecurityPrincipal_CreatedUtc] DEFAULT (SYSUTCDATETIME()),
    [ModifiedUtc]         DATETIME2(3) NULL,

    CONSTRAINT [PK_SecurityPrincipal]
        PRIMARY KEY CLUSTERED ([SecurityPrincipalId]),

    CONSTRAINT [UQ_SecurityPrincipal_Type_Name]
        UNIQUE ([PrincipalType], [PrincipalName]),

    CONSTRAINT [CK_SecurityPrincipal_PrincipalType]
        CHECK ([PrincipalType] IN ('User', 'Group', 'ServicePrincipal'))
);
GO

CREATE UNIQUE NONCLUSTERED INDEX [UX_SecurityPrincipal_ExternalObjectId]
    ON [security].[SecurityPrincipal] ([ExternalObjectId])
    WHERE [ExternalObjectId] IS NOT NULL;
GO
