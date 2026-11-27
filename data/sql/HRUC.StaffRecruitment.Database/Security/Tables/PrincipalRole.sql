CREATE TABLE [security].[PrincipalRole]
(
    [SecurityPrincipalId] INT NOT NULL,
    [RoleId]              INT NOT NULL,
    [AssignedUtc]         DATETIME2(3) NOT NULL
        CONSTRAINT [DF_PrincipalRole_AssignedUtc] DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT [PK_PrincipalRole]
        PRIMARY KEY CLUSTERED ([SecurityPrincipalId], [RoleId]),

    CONSTRAINT [FK_PrincipalRole_SecurityPrincipal]
        FOREIGN KEY ([SecurityPrincipalId])
        REFERENCES [security].[SecurityPrincipal] ([SecurityPrincipalId]),

    CONSTRAINT [FK_PrincipalRole_Role]
        FOREIGN KEY ([RoleId])
        REFERENCES [security].[Role] ([RoleId])
);
GO

CREATE NONCLUSTERED INDEX [IX_PrincipalRole_RoleId]
    ON [security].[PrincipalRole] ([RoleId], [SecurityPrincipalId]);
GO
