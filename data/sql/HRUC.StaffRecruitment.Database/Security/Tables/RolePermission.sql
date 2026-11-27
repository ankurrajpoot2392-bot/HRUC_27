CREATE TABLE [security].[RolePermission]
(
    [RoleId]          INT NOT NULL,
    [PermissionId]    INT NOT NULL,
    [GrantedUtc]      DATETIME2(3) NOT NULL
        CONSTRAINT [DF_RolePermission_GrantedUtc] DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT [PK_RolePermission]
        PRIMARY KEY CLUSTERED ([RoleId], [PermissionId]),

    CONSTRAINT [FK_RolePermission_Role]
        FOREIGN KEY ([RoleId])
        REFERENCES [security].[Role] ([RoleId]),

    CONSTRAINT [FK_RolePermission_Permission]
        FOREIGN KEY ([PermissionId])
        REFERENCES [security].[Permission] ([PermissionId])
);
GO

CREATE NONCLUSTERED INDEX [IX_RolePermission_PermissionId]
    ON [security].[RolePermission] ([PermissionId], [RoleId]);
GO
