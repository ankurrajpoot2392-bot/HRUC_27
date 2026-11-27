PRINT 'Seeding security.Role';

MERGE [security].[Role] AS Target
USING
(
    VALUES
        (
            'STAFFING_REQUESTER',
            N'Requester',
            'STAFFING',
            N'Create and track staffing requests',
            1
        ),
        (
            'STAFFING_FINANCE_BUSINESS_PARTNER',
            N'Finance Business Partner',
            'STAFFING',
            N'Review and process staffing requests',
            1
        ),
        (
            'POD_REQUESTER',
            N'POD (HR) Requester',
            'STAFFING',
            N'Create and track all staffing requests',
            1
        ),
        (
            'POD_VIEWER',
            N'POD (HR) Viewer',
            'STAFFING',
            N'View all staffing requests',
            1
        ),
        (
            'CONTRIBUTOR',
            N'Application Contributor',
            'STAFFING',
            N'Contribute to the application by creating and editing data',
            1
        ),
        (
            'ADMINISTRATOR',
            N'Application Administrator',
            'STAFFING',
            N'Administer the application by managing users, roles, and permissions',
            1
        ),
        (
            'SUPER ADMINISTRATOR',
            N'Dashboard Administrator',
            'ALL',
            N'Dashboard administrator with full access to all features and data',
            1
        ),
        (
            'STAFFING_CROSSDEPT_REQUESTER',
            N'Cross Department Requester',
            'STAFFING',
            N'Create and track staffing requests for any department',
            1
        )
) AS Source
(
    [RoleCode],
    [RoleName],
    [UseCaseCode],
    [Description],
    [IsActive]
)
ON Target.[RoleCode] = Source.[RoleCode]

WHEN MATCHED THEN
    UPDATE SET
        [RoleName]    = Source.[RoleName],
        [UseCaseCode] = Source.[UseCaseCode],
        [Description] = Source.[Description],
        [IsActive]    = Source.[IsActive],
        [ModifiedUtc] = SYSUTCDATETIME()

WHEN NOT MATCHED BY TARGET THEN
    INSERT
    (
        [RoleCode],
        [RoleName],
        [UseCaseCode],
        [Description],
        [IsActive]
    )
    VALUES
    (
        Source.[RoleCode],
        Source.[RoleName],
        Source.[UseCaseCode],
        Source.[Description],
        Source.[IsActive]
    );

GO
