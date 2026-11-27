-- HRUC staffing reference data v0.2 | CostCentre
-- AUTHORITATIVE SOURCE: Cost Centres with Dept, College Mapping v1.0.xlsx
-- No historical/legacy mapping union. No DELETE.
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @Source TABLE ([CostCentreCode] VARCHAR(100) NOT NULL PRIMARY KEY, [CostCentreName] NVARCHAR(200) NOT NULL);
INSERT INTO @Source ([CostCentreCode], [CostCentreName]) VALUES
    ('016', N'Student Engagement'),
    ('019', N'App and Skills - AEB/PFU'),
    ('020', N'App & Skill - ER Services'),
    ('023', N'Hair & Beauty Commercial'),
    ('024', N'ENGTI - Engineering - Com'),
    ('025', N'Commercial'),
    ('026', N'Commercial'),
    ('027', N'Commercial'),
    ('028', N'Commercial'),
    ('029', N'Commercial'),
    ('030', N'Commercial'),
    ('033', N'Commercial'),
    ('043', N'N/A'),
    ('061', N'EFLS - Basic Education'),
    ('062', N'Foundation Learning'),
    ('063', N'The Kings Trust'),
    ('064', N'Early Years'),
    ('071', N'Estates - Lettings'),
    ('072', N'Digital Learning'),
    ('073', N'EFLS - Learning Support'),
    ('074', N'Deaf Support'),
    ('076', N'Student Support'),
    ('077', N'N/A'),
    ('078', N'Marketing'),
    ('080', N'Finance  - CFO'),
    ('082', N'IT'),
    ('083', N'Funding'),
    ('084', N'Finance'),
    ('087', N'Employability'),
    ('088', N'Academic Standards'),
    ('090', N'People Directorate'),
    ('100', N'ESOL English & Maths'),
    ('111', N'ENMA - FS English'),
    ('112', N'ENMA - GCSE English'),
    ('113', N'ENMA - FS Maths'),
    ('114', N'GCSE Maths'),
    ('210', N'HBHEP - Art'),
    ('230', N'HBHEP - Media'),
    ('240', N'HBHEP - Performing Arts'),
    ('250', N'HBHEP - Music'),
    ('310', N'HBHEP - Hair'),
    ('320', N'HBHEP - Beauty'),
    ('330', N'HBHEP - Hospitality'),
    ('410', N'Mechanical Engineering'),
    ('430', N'Electrical & Electronics'),
    ('440', N'ENGTI - Motor vehicles'),
    ('460', N'Building Services'),
    ('510', N'CIT - IT'),
    ('530', N'CIT - Computing'),
    ('600', N'Business School'),
    ('610', N'Business - Accounting'),
    ('620', N'Teacher Training'),
    ('630', N'Business - Mngt & Prof'),
    ('670', N'Business - Vocational'),
    ('710', N'STPS - Sport'),
    ('720', N'STPS - Public Services'),
    ('750', N'Health & Social Care'),
    ('770', N'STPS - Travel'),
    ('800', N'The Academy'),
    ('810', N'The Academy - Science'),
    ('811', N'STEM Centre - Science'),
    ('820', N'The Academy - Maths'),
    ('830', N'The Academy - Humanities'),
    ('840', N'The Academy - English'),
    ('850', N'The Academy - Business'),
    ('903', N'HBHEP - Work Based Learn'),
    ('904', N'TAS - Electrical'),
    ('905', N'WBL'),
    ('906', N'WBL Business'),
    ('909', N'Health & Social Care WBL');

BEGIN TRY
 BEGIN TRANSACTION;
 UPDATE T SET T.[CostCentreName]=S.[CostCentreName], T.ModifiedUtc=SYSUTCDATETIME()
 FROM staffing.[CostCentre] T JOIN @Source S ON T.[CostCentreCode]=S.[CostCentreCode]
 WHERE T.[CostCentreName]<>S.[CostCentreName];
 INSERT INTO staffing.[CostCentre] ([CostCentreCode], [CostCentreName])
 SELECT S.[CostCentreCode], S.[CostCentreName] FROM @Source S WHERE NOT EXISTS (SELECT 1 FROM staffing.[CostCentre] T WITH (UPDLOCK,HOLDLOCK) WHERE T.[CostCentreCode]=S.[CostCentreCode]);
 COMMIT TRANSACTION;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
 THROW;
END CATCH;

GO