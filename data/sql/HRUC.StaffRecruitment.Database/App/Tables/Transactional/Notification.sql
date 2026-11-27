CREATE TABLE [app].[Notification]
(
    [NotificationId] BIGINT IDENTITY(1,1) NOT NULL,

    -- Related staffing request
    [StaffingRequestId] BIGINT NOT NULL,

    -- Optional approval record
    [StaffingRequestApprovalId] BIGINT NULL,

    -- Notification content
    [NotificationType] VARCHAR(100) NOT NULL,
    [Title] NVARCHAR(200) NOT NULL,
    [Message] NVARCHAR(1000) NULL,

    -- UI navigation
    [ActionUrl] NVARCHAR(1000) NULL,

    -- Timestamps
    [CreatedUtc] DATETIME2(3) NOT NULL
        CONSTRAINT [DF_Notification_CreatedUtc]
        DEFAULT SYSUTCDATETIME(),

    [ExpiresUtc] DATETIME2(3) NULL,

    CONSTRAINT [PK_Notification]
        PRIMARY KEY CLUSTERED ([NotificationId]),

    CONSTRAINT [FK_Notification_StaffingRequest]
        FOREIGN KEY ([StaffingRequestId])
        REFERENCES [staffing].[StaffingRequest]([StaffingRequestId]),

    CONSTRAINT [FK_Notification_StaffingRequestApproval]
        FOREIGN KEY ([StaffingRequestApprovalId])
        REFERENCES [staffing].[StaffingRequestApproval]
                   ([StaffingRequestApprovalId])
);
GO

CREATE NONCLUSTERED INDEX [IX_Notification_StaffingRequest]
ON [app].[Notification]
(
    [StaffingRequestId],
    [CreatedUtc] DESC
);
GO