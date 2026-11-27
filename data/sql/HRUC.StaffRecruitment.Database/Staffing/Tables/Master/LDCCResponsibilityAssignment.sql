CREATE TABLE [staffing].[LDCCResponsibilityAssignment]
(
    [ResponsibilityAssignmentId] BIGINT IDENTITY(1,1) NOT NULL,
    [LocationDepartmentCostCentreId] INT NOT NULL,
    [ResponsibilityTypeId] SMALLINT NOT NULL,
    [SecurityPrincipalId] INT NOT NULL,
    [EffectiveFromUtc] DATETIME2(3) NOT NULL
        CONSTRAINT [DF_LDCCResp_From] DEFAULT (SYSUTCDATETIME()),
    [EffectiveToUtc] DATETIME2(3) NULL,
    [IsActive] BIT NOT NULL
        CONSTRAINT [DF_LDCCResp_IsActive] DEFAULT (1),
    [SourceReference] NVARCHAR(100) NULL,
    [CreatedUtc] DATETIME2(3) NOT NULL
        CONSTRAINT [DF_LDCCResp_Created] DEFAULT (SYSUTCDATETIME()),
    [ModifiedUtc] DATETIME2(3) NULL,
    CONSTRAINT [PK_LDCCResponsibilityAssignment]
        PRIMARY KEY CLUSTERED ([ResponsibilityAssignmentId]),
    CONSTRAINT [CK_LDCCResp_Validity]
        CHECK ([EffectiveToUtc] IS NULL OR [EffectiveToUtc] > [EffectiveFromUtc]),
    CONSTRAINT [FK_LDCCResp_LDCC]
        FOREIGN KEY ([LocationDepartmentCostCentreId])
        REFERENCES [staffing].[LocationDepartmentCostCentre]([LocationDepartmentCostCentreId]),
    CONSTRAINT [FK_LDCCResp_Type]
        FOREIGN KEY ([ResponsibilityTypeId])
        REFERENCES [staffing].[ResponsibilityType]([ResponsibilityTypeId]),
    CONSTRAINT [FK_LDCCResp_Principal]
        FOREIGN KEY ([SecurityPrincipalId])
        REFERENCES [security].[SecurityPrincipal]([SecurityPrincipalId])
);
GO