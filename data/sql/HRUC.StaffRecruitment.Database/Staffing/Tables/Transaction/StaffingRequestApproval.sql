CREATE TABLE [staffing].[StaffingRequestApproval]
(
    [StaffingRequestApprovalId] BIGINT IDENTITY(1,1) NOT NULL,
    [StaffingRequestId]         BIGINT NOT NULL,

    [ApprovalStageCode]         VARCHAR(100) NOT NULL,
    [ReviewerPrincipalId]       INT NULL,

    [DecisionCode]              VARCHAR(100) NULL,
    [Comments]                  NVARCHAR(MAX) NULL,

    [DecisionUtc]               DATETIME2(3) NULL,
    [CreatedUtc]                DATETIME2(3) NOT NULL
        CONSTRAINT [DF_StaffingRequestApproval_CreatedUtc] DEFAULT (SYSUTCDATETIME()),
    [ModifiedUtc]               DATETIME2(3) NULL,

    CONSTRAINT [PK_StaffingRequestApproval]
        PRIMARY KEY CLUSTERED ([StaffingRequestApprovalId]),

    CONSTRAINT [FK_StaffingRequestApproval_StaffingRequest]
        FOREIGN KEY ([StaffingRequestId])
        REFERENCES [staffing].[StaffingRequest] ([StaffingRequestId]),

    CONSTRAINT [FK_StaffingRequestApproval_ReviewerPrincipal]
        FOREIGN KEY ([ReviewerPrincipalId])
        REFERENCES [security].[SecurityPrincipal] ([SecurityPrincipalId])
);
GO

CREATE NONCLUSTERED INDEX [IX_StaffingRequestApproval_Request]
    ON [staffing].[StaffingRequestApproval] ([StaffingRequestId], [ApprovalStageCode]);
GO

CREATE NONCLUSTERED INDEX [IX_StaffingRequestApproval_Reviewer]
    ON [staffing].[StaffingRequestApproval] ([ReviewerPrincipalId]);
GO
