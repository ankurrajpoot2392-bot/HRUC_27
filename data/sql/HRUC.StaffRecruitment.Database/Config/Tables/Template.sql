CREATE TABLE [config].[Template]
(
    [TemplateId] BIGINT IDENTITY(1,1) NOT NULL,

    [ApplicationName] NVARCHAR(100) NOT NULL,

    [Environment] NVARCHAR(20) NOT NULL
        CONSTRAINT [DF_Template_Environment]
        DEFAULT ('All'),

    [TemplateKey] NVARCHAR(200) NOT NULL,

    [TemplateType] VARCHAR(30) NOT NULL
        CONSTRAINT [DF_Template_TemplateType]
        DEFAULT ('Email'),

    [TemplateName] NVARCHAR(200) NOT NULL,

    [Description] NVARCHAR(1000) NULL,

    [Subject] NVARCHAR(500) NULL,

    [Body] NVARCHAR(MAX) NOT NULL,

    [ContentType] VARCHAR(50) NOT NULL
        CONSTRAINT [DF_Template_ContentType]
        DEFAULT ('text/html'),

    [LanguageCode] VARCHAR(10) NOT NULL
        CONSTRAINT [DF_Template_LanguageCode]
        DEFAULT ('en-GB'),

    [ParametersJson] NVARCHAR(MAX) NULL,
    [AttachmentName] NVARCHAR(256) NULL,
    [Version] INT NOT NULL
        CONSTRAINT [DF_Template_Version]
        DEFAULT (1),

    [IsActive] BIT NOT NULL
        CONSTRAINT [DF_Template_IsActive]
        DEFAULT (1),

    [CreatedUtc] DATETIME2(3) NOT NULL
        CONSTRAINT [DF_Template_CreatedUtc]
        DEFAULT (SYSUTCDATETIME()),

    [CreatedBy] NVARCHAR(200) NULL,

    [ModifiedUtc] DATETIME2(3) NULL,
    [ModifiedBy] NVARCHAR(200) NULL,

    CONSTRAINT [PK_Template]
        PRIMARY KEY CLUSTERED ([TemplateId]),

    CONSTRAINT [UQ_Template_KeyVersion]
        UNIQUE
        (
            [ApplicationName],
            [Environment],
            [TemplateType],
            [TemplateKey],
            [LanguageCode],
            [Version]
        ),

    CONSTRAINT [CK_Template_ParametersJson]
        CHECK
        (
            [ParametersJson] IS NULL
            OR ISJSON([ParametersJson]) = 1
        ),

    CONSTRAINT [CK_Template_Version]
        CHECK ([Version] > 0)
);
GO