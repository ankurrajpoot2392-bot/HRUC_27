SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;

    ;WITH [Seed] AS
    (
        SELECT * FROM (VALUES
            ('FINANCE_BP',          N'Finance Business Partner', 'Finance',   10),
            ('HEAD_OF_SCHOOL',      N'Head of School',           'Academic',  20),
            ('ASSISTANT_PRINCIPAL', N'Assistant Principal',      'Academic',  30),
            ('PRINCIPAL',           N'Principal',                'Academic',  40),
            ('MANAGER',             N'Manager',                  'Corporate', 50),
            ('ASSISTANT_DIRECTOR',  N'Assistant Director',       'Corporate', 60),
            ('DIRECTOR',            N'Director',                 'Corporate', 70)
        ) AS v ([ResponsibilityCode], [ResponsibilityName], [ResponsibilityGroup], [DisplayOrder])
    )
    INSERT INTO [staffing].[ResponsibilityType]
        ([ResponsibilityCode], [ResponsibilityName], [ResponsibilityGroup], [DisplayOrder])
    SELECT s.[ResponsibilityCode], s.[ResponsibilityName], s.[ResponsibilityGroup], s.[DisplayOrder]
    FROM [Seed] s
    WHERE NOT EXISTS
    (
        SELECT 1
        FROM [staffing].[ResponsibilityType] t WITH (UPDLOCK, HOLDLOCK)
        WHERE t.[ResponsibilityCode] = s.[ResponsibilityCode]
    );
    PRINT CONCAT('ResponsibilityType newly seeded: ', @@ROWCOUNT);

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;