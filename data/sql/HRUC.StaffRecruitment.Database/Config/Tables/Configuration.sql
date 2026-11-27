CREATE TABLE [config].[Configuration]
(
    [ConfigurationId] BIGINT IDENTITY(1,1) NOT NULL,

    [ApplicationName] NVARCHAR(100) NOT NULL,
    [Environment] NVARCHAR(20) NOT NULL
        CONSTRAINT [DF_Configuration_Environment]
        DEFAULT ('All'),

    [Category] NVARCHAR(100) NOT NULL,
    [ConfigurationKey] NVARCHAR(200) NOT NULL,

    [ConfigurationValue] NVARCHAR(MAX) NULL,

    [ValueType] VARCHAR(20) NOT NULL
        CONSTRAINT [DF_Configuration_ValueType]
        DEFAULT ('String'),

    [Description] NVARCHAR(1000) NULL,
    

    [IsActive] BIT NOT NULL
        CONSTRAINT [DF_Configuration_IsActive]
        DEFAULT (1),

    [CreatedUtc] DATETIME2(3) NOT NULL
        CONSTRAINT [DF_Configuration_CreatedUtc]
        DEFAULT (SYSUTCDATETIME()),

    [CreatedBy] NVARCHAR(200) NULL,

    [ModifiedUtc] DATETIME2(3) NULL,
    [ModifiedBy] NVARCHAR(200) NULL,

    CONSTRAINT [PK_Configuration]
        PRIMARY KEY CLUSTERED ([ConfigurationId]),

    CONSTRAINT [UQ_Configuration_Key]
        UNIQUE
        (
            [ApplicationName],
            [Environment],
            [Category],
            [ConfigurationKey]
        ),

    CONSTRAINT [CK_Configuration_ValueType]
        CHECK
        (
            [ValueType] IN
            (
                'String',
                'Integer',
                'Decimal',
                'Boolean',
                'JSON'
            )
        ),

    CONSTRAINT [CK_Configuration_JSON]
        CHECK
        (
            [ValueType] <> 'JSON'
            OR [ConfigurationValue] IS NULL
            OR ISJSON([ConfigurationValue]) = 1
        )
);
GO