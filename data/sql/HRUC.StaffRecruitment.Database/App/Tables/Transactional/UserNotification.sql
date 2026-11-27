CREATE TABLE [app].[UserNotification]
(
    [UserNotificationId] BIGINT IDENTITY(1,1) NOT NULL,

    [NotificationId] BIGINT NOT NULL,
    [SecurityPrincipalId] INT NOT NULL,

    [IsRead] BIT NOT NULL
        CONSTRAINT [DF_UserNotification_IsRead]
        DEFAULT (0),

    [ReadUtc] DATETIME2(3) NULL,

    [IsDismissed] BIT NOT NULL
        CONSTRAINT [DF_UserNotification_IsDismissed]
        DEFAULT (0),

    [DismissedUtc] DATETIME2(3) NULL,

    [CreatedUtc] DATETIME2(3) NOT NULL
        CONSTRAINT [DF_UserNotification_CreatedUtc]
        DEFAULT SYSUTCDATETIME(),

    CONSTRAINT [PK_UserNotification]
        PRIMARY KEY CLUSTERED ([UserNotificationId]),

    CONSTRAINT [FK_UserNotification_Notification]
        FOREIGN KEY ([NotificationId])
        REFERENCES [app].[Notification]([NotificationId]),

    CONSTRAINT [FK_UserNotification_SecurityPrincipal]
        FOREIGN KEY ([SecurityPrincipalId])
        REFERENCES [security].[SecurityPrincipal]
                   ([SecurityPrincipalId]),

    CONSTRAINT [UQ_UserNotification_Recipient]
        UNIQUE ([NotificationId], [SecurityPrincipalId])
);
GO

CREATE NONCLUSTERED INDEX [IX_UserNotification_Unread]
ON [app].[UserNotification]
(
    [SecurityPrincipalId],
    [CreatedUtc] DESC
)
INCLUDE ([NotificationId])
WHERE [IsRead] = 0 AND [IsDismissed] = 0;
GO