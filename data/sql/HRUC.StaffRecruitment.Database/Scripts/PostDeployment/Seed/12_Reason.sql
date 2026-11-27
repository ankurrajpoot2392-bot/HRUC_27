PRINT 'Seeding staffing.Reason';

MERGE [staffing].[Reason] AS Target
USING
(
    VALUES
        ('VACANT_POST',          N'To fill in a vacant post',             'VAC', 'TU', 'Temporary Unfilled', 1),
    ('LONGTERM_SICKNESS',    N'To cover for long term sickness',      'SIC', 'TF', 'Temporary Filled',   1),
    ('MATERNITY_PATERNITY',  N'To cover for Maternity or Paternity',  'MPL', 'TF', 'Temporary Filled',   1),
    ('REMISSION',            N'To cover Remission hours',             'REM', 'TF', 'Temporary Filled',   1),
    ('ADDITIONAL_PORTFOLIO', N'To fill additional portfolio hours',  'POR', 'TP', 'True Portfolio',     1),
    ('OTHER',                N'Other',                                'OTH', NULL, 'N/A',                1)
) AS Source
(
    [ReasonCode],
    [ReasonName],
    [ReasonPrefix],
    [EstablishmentNumberPrefix],
    [EstablishmentNumberPrefixDescription],
    [IsActive]
)
ON Target.[ReasonCode] = Source.[ReasonCode]

WHEN MATCHED THEN
    UPDATE SET
        Target.[ReasonName]  = Source.[ReasonName],
        Target.[ReasonPrefix] = Source.[ReasonPrefix],
        Target.[EstablishmentNumberPrefix] = Source.[EstablishmentNumberPrefix],
        Target.[EstablishmentNumberPrefixDescription] = Source.[EstablishmentNumberPrefixDescription],
        Target.[IsActive]    = Source.[IsActive],
        Target.[ModifiedUtc] = SYSUTCDATETIME()

WHEN NOT MATCHED BY TARGET THEN
    INSERT
    (
        [ReasonCode],
        [ReasonName],
        [ReasonPrefix],
        [EstablishmentNumberPrefix],
        [EstablishmentNumberPrefixDescription],
        [IsActive]
    )
    VALUES
    (
        Source.[ReasonCode],
        Source.[ReasonName],
        Source.[ReasonPrefix],
        Source.[EstablishmentNumberPrefix],
        Source.[EstablishmentNumberPrefixDescription],
        Source.[IsActive]
    );

GO