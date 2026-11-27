PRINT 'Seeding staffing.StaffCategory';

MERGE [staffing].[StaffCategory] AS Target
USING
(
    VALUES
        ('TERM_TIME', N'Term time only', 1),
        ('FULL_TIME',  N'Full time',  1),
        ('CASUAL',    N'Casual cover - sickness, planned appointments',          1)
) AS Source
(
    [StaffCategoryCode],
    [StaffCategoryName],
    [IsActive]
)
ON Target.[StaffCategoryCode] = Source.[StaffCategoryCode]

WHEN MATCHED THEN
    UPDATE SET
        [StaffCategoryName] = Source.[StaffCategoryName],
        [IsActive]          = Source.[IsActive],
        [ModifiedUtc]       = SYSUTCDATETIME()

WHEN NOT MATCHED BY TARGET THEN
    INSERT ([StaffCategoryCode], [StaffCategoryName], [IsActive])
    VALUES (Source.[StaffCategoryCode], Source.[StaffCategoryName], Source.[IsActive]);

GO

