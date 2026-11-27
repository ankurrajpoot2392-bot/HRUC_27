MERGE [staffing].[TypeOfStaff] AS Target
USING
(
    VALUES
        ('TEACHING', N'Teaching', 1),
        ('SUPPORT',  N'Support',  1)
) AS Source
(
    TypeOfStaffCode,
    TypeOfStaffName,
    IsActive
)
ON Target.TypeOfStaffCode = Source.TypeOfStaffCode

WHEN MATCHED AND
(
    Target.TypeOfStaffName <> Source.TypeOfStaffName
    OR Target.IsActive <> Source.IsActive
)
THEN UPDATE SET
    TypeOfStaffName = Source.TypeOfStaffName,
    IsActive = Source.IsActive,
    ModifiedUtc = SYSUTCDATETIME()

WHEN NOT MATCHED BY TARGET
THEN INSERT
(
    TypeOfStaffCode,
    TypeOfStaffName,
    IsActive
)
VALUES
(
    Source.TypeOfStaffCode,
    Source.TypeOfStaffName,
    Source.IsActive
);
GO