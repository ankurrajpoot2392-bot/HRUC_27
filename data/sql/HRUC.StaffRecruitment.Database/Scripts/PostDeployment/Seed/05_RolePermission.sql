PRINT 'Seeding security.RolePermission';

;WITH SourceMappings AS
(
    SELECT
        r.[RoleId],
        p.[PermissionId]
    FROM
    (
        VALUES
            -- Requester
            ('STAFFING_REQUESTER', 'staffing.request.create'),
            ('STAFFING_REQUESTER', 'staffing.request.read.own'),
            ('STAFFING_REQUESTER', 'staffing.request.update.own'),

            -- Finance Business Partner
            ('STAFFING_FINANCE_BUSINESS_PARTNER', 'staffing.request.read.all'),
            ('STAFFING_FINANCE_BUSINESS_PARTNER', 'staffing.finance.review'),
            ('STAFFING_FINANCE_BUSINESS_PARTNER', 'staffing.finance.request_clarification'),
            ('STAFFING_FINANCE_BUSINESS_PARTNER', 'staffing.finance.decide'),
            ('STAFFING_FINANCE_BUSINESS_PARTNER', 'staffing.audit.read'),
            ('STAFFING_FINANCE_BUSINESS_PARTNER', 'staffing.report.export')
    ) v
    (
        [RoleCode],
        [PermissionCode]
    )

    INNER JOIN [security].[Role] r
        ON r.[RoleCode] = v.[RoleCode]

    INNER JOIN [security].[Permission] p
        ON p.[PermissionCode] = v.[PermissionCode]
)

MERGE [security].[RolePermission] AS Target
USING SourceMappings AS Source

ON  Target.[RoleId] = Source.[RoleId]
AND Target.[PermissionId] = Source.[PermissionId]

WHEN NOT MATCHED BY TARGET THEN
    INSERT
    (
        [RoleId],
        [PermissionId]
    )
    VALUES
    (
        Source.[RoleId],
        Source.[PermissionId]
    );

GO