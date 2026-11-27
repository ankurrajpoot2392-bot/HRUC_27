PRINT 'Seeding security.Permission';

MERGE [security].[Permission] AS Target
USING
(
    VALUES
        ('staffing.request.create',                N'Create staffing requests', 1),
        ('staffing.request.read.own',              N'Read own staffing requests', 1),
        ('staffing.request.update.own',            N'Update own staffing requests', 1),

        ('staffing.request.read.all',              N'Read all staffing requests', 1),
        ('staffing.finance.review',                N'Perform staffing finance review', 1),
        ('staffing.finance.request_clarification', N'Request clarification during finance review', 1),
        ('staffing.finance.decide',                N'Record finance decision on staffing requests', 1),

        ('staffing.audit.read',                    N'Read staffing audit information', 1),
        ('staffing.report.export',                 N'Export staffing reports', 1)
) AS Source
(
    [PermissionCode],
    [Description],
    [IsActive]
)
ON Target.[PermissionCode] = Source.[PermissionCode]

WHEN MATCHED THEN
    UPDATE SET
        [Description] = Source.[Description],
        [IsActive]    = Source.[IsActive],
        [ModifiedUtc] = SYSUTCDATETIME()

WHEN NOT MATCHED BY TARGET THEN
    INSERT
    (
        [PermissionCode],
        [Description],
        [IsActive]
    )
    VALUES
    (
        Source.[PermissionCode],
        Source.[Description],
        Source.[IsActive]
    );

GO