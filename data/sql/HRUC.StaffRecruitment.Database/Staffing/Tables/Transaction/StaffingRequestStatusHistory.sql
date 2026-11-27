CREATE TABLE [staffing].[StaffingRequestStatusHistory]
(
    [StaffingRequestStatusHistoryId] BIGINT IDENTITY(1,1) NOT NULL,
    [StaffingRequestId]              BIGINT NOT NULL,
    [StatusId]                       INT NOT NULL,
    [ChangedByPrincipalId]           INT NULL,
    [Comments]                       NVARCHAR(1000) NULL,
    [ApprovedFrom]                   DATETIME2(3) NULL,
    [ApprovedTo]                     DATETIME2(3) NULL,
    [AttachmentPath]                 NVARCHAR(512) NULL,
    [ApprovedExtensionFromDate]      DATETIME2(3) NULL,
    [ApprovedExtensionToDate]        DATETIME2(3) NULL,
    [ChangedUtc]                     DATETIME2(3) NOT NULL
        CONSTRAINT [DF_StaffingRequestStatusHistory_ChangedUtc] DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT [PK_StaffingRequestStatusHistory]
        PRIMARY KEY CLUSTERED ([StaffingRequestStatusHistoryId]),

    CONSTRAINT [FK_StaffingRequestStatusHistory_StaffingRequest]
        FOREIGN KEY ([StaffingRequestId])
        REFERENCES [staffing].[StaffingRequest] ([StaffingRequestId]),

    CONSTRAINT [FK_StaffingRequestStatusHistory_Status]
        FOREIGN KEY ([StatusId])
        REFERENCES [staffing].[Status] ([StatusId]),

    CONSTRAINT [FK_StaffingRequestStatusHistory_ChangedByPrincipal]
        FOREIGN KEY ([ChangedByPrincipalId])
        REFERENCES [security].[SecurityPrincipal] ([SecurityPrincipalId])
);
GO

CREATE NONCLUSTERED INDEX [IX_StaffingRequestStatusHistory_Request_ChangedUtc]
    ON [staffing].[StaffingRequestStatusHistory] ([StaffingRequestId], [ChangedUtc] DESC);
GO
