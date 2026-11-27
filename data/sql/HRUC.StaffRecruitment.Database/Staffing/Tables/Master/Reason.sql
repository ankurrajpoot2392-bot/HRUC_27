CREATE TABLE [staffing].[Reason]
(
    [ReasonId]        INT IDENTITY(1,1) NOT NULL,
    [ReasonCode]      VARCHAR(100) NOT NULL,
    [ReasonPrefix]    VARCHAR(3) NULL,
    [EstablishmentNumberPrefix]    VARCHAR(2) NULL,
    [EstablishmentNumberPrefixDescription]    VARCHAR(512) NULL,
    [ReasonName]      NVARCHAR(250) NOT NULL,
    [IsActive]        BIT NOT NULL
        CONSTRAINT [DF_Reason_IsActive] DEFAULT (1),
    [CreatedUtc]      DATETIME2(3) NOT NULL
        CONSTRAINT [DF_Reason_CreatedUtc] DEFAULT (SYSUTCDATETIME()),
    [ModifiedUtc]     DATETIME2(3) NULL,

    CONSTRAINT [PK_Reason]
        PRIMARY KEY CLUSTERED ([ReasonId]),

    CONSTRAINT [UQ_Reason_Code]
        UNIQUE ([ReasonCode])
);
GO
