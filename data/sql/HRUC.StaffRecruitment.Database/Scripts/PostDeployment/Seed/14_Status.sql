PRINT 'Seeding staffing.Status';

MERGE [staffing].[Status] AS Target
USING
(
    VALUES
        ('SUBMITTED',              N'Submitted',              0, 1),
        ('RETURNED',                N'Returned',                0, 1),
        ('APPROVED',               N'Approved',               0, 1),
        ('REJECTED',               N'Rejected',               0, 1),
        ('OUTOFBUDGET',               N'Awaiting Business Justification',               1, 1),
        ('EXTNSSUBMITTED',              N'Extension Submitted',              0, 1),        
        ('EXTNSAPPROVED',               N'Extension Approved',               0, 1),
        ('EXTNSREJECTED',               N'Extension Rejected',               0, 1)
        

) AS Source
(
    [StatusCode],
    [StatusName],
    [IsTerminal],
    [IsActive]
)
ON Target.[StatusCode] = Source.[StatusCode]

WHEN MATCHED THEN
    UPDATE SET
        [StatusName]  = Source.[StatusName],
        [IsTerminal]  = Source.[IsTerminal],
        [IsActive]    = Source.[IsActive],
        [ModifiedUtc] = SYSUTCDATETIME()

WHEN NOT MATCHED BY TARGET THEN
    INSERT ([StatusCode], [StatusName], [IsTerminal], [IsActive])
    VALUES (Source.[StatusCode], Source.[StatusName], Source.[IsTerminal], Source.[IsActive]);

GO
