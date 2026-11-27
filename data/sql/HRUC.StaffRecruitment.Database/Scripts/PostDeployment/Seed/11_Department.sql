-- HRUC staffing reference data v0.2 | Department
-- AUTHORITATIVE SOURCE: Cost Centres with Dept, College Mapping v1.0.xlsx
-- No historical/legacy mapping union. No DELETE.
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @Source TABLE ([DepartmentCode] VARCHAR(100) NOT NULL PRIMARY KEY, [DepartmentName] NVARCHAR(200) NOT NULL);
INSERT INTO @Source ([DepartmentCode], [DepartmentName]) VALUES
    ('CS_DIRSS', N'Student Services (CS)'),
    ('CS_EST', N'Estates and Facilities (CS)'),
    ('CS_EXEC', N'Executive (CS)'),
    ('CS_FIN', N'Finance (CS)'),
    ('CS_FUND', N'Funding and MIS (CS)'),
    ('CS_IT', N'IT Services (CS)'),
    ('CS_MARK', N'Marketing (CS)'),
    ('CS_POD', N'People and OD (CS)'),
    ('CS_QUAL', N'Quality Process (CS)'),
    ('GR_APS', N'Apprenticeships and Skills'),
    ('GR_TAS', N'Technical Apprenticeship Schl'),
    ('HC_BDSHSC', N'Build Srv Health Soc Care (HC)'),
    ('HC_BHSB', N'Business Hair Beauty Sprt (HC)'),
    ('HC_EEM', N'ESOL English Maths (HC)'),
    ('HC_FLA', N'Foundation Learning (HC)'),
    ('HC_SIM', N'Science IT Media (HC)'),
    ('RC_BSHCST', N'Business Hospitality Sprt (RC)'),
    ('RC_COMPSCI', N'Computing and Science (RC)'),
    ('RC_CONENG', N'Construction Engineering (RC)'),
    ('RC_ESEM', N'ESOL English Maths (RC)'),
    ('RC_FLA', N'Foundation Learning ILS (RC)'),
    ('RC_HEYSL', N'HEY Supported Learning (RC)'),
    ('RC_PAMED', N'Performing Vis Arts Media (RC)'),
    ('RC_SFC', N'6th Form Centre (RC)'),
    ('UC_BS', N'Business School (UC)'),
    ('UC_COMP', N'Computing (UC)'),
    ('UC_ELTFLS', N'ELT FLS (UC)'),
    ('UC_ENGME', N'Engineering Mech and Elec (UC)'),
    ('UC_ENGTI', N'Engineering Tech and Inno (UC)'),
    ('UC_ENMA', N'English and Maths (UC)'),
    ('UC_HBHEP', N'HBHEP (UC)'),
    ('UC_HSCCA', N'Hlth Soc Care Creative St (UC)'),
    ('UC_STPS', N'Sports Travel Public Srvs (UC)'),
    ('UC_TT', N'Teacher Training (UC)'),
    ('UC_UCA', N'Sixth Form (UC)');

BEGIN TRY
 BEGIN TRANSACTION;
 UPDATE T SET T.[DepartmentName]=S.[DepartmentName], T.ModifiedUtc=SYSUTCDATETIME()
 FROM staffing.[Department] T JOIN @Source S ON T.[DepartmentCode]=S.[DepartmentCode]
 WHERE T.[DepartmentName]<>S.[DepartmentName];
 INSERT INTO staffing.[Department] ([DepartmentCode], [DepartmentName])
 SELECT S.[DepartmentCode], S.[DepartmentName] FROM @Source S WHERE NOT EXISTS (SELECT 1 FROM staffing.[Department] T WITH (UPDLOCK,HOLDLOCK) WHERE T.[DepartmentCode]=S.[DepartmentCode]);
 COMMIT TRANSACTION;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
 THROW;
END CATCH;

GO