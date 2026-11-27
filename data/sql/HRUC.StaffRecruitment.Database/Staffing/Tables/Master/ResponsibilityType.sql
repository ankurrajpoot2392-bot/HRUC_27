CREATE TABLE [staffing].[ResponsibilityType]
(
    [ResponsibilityTypeId] SMALLINT IDENTITY(1,1) NOT NULL,
    [ResponsibilityCode] VARCHAR(40) NOT NULL,
    [ResponsibilityName] NVARCHAR(100) NOT NULL,
    [ResponsibilityGroup] VARCHAR(20) NOT NULL,
    [DisplayOrder] TINYINT NOT NULL,
    [IsActive] BIT NOT NULL
        CONSTRAINT [DF_ResponsibilityType_IsActive] DEFAULT (1),
    CONSTRAINT [PK_StaffingResponsibilityType]
        PRIMARY KEY CLUSTERED ([ResponsibilityTypeId]),
    CONSTRAINT [UQ_ResponsibilityType_Code]
        UNIQUE NONCLUSTERED ([ResponsibilityCode]),
    CONSTRAINT [CK_ResponsibilityType_Group]
        CHECK ([ResponsibilityGroup] IN ('Finance', 'Academic', 'Corporate'))
);