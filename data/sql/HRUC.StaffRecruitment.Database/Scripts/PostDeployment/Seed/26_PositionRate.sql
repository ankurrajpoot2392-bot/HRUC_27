PRINT 'Seeding staffing.PositionRate';
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @Source TABLE
(
    PositionCode VARCHAR(100) NOT NULL PRIMARY KEY,
    RateMin DECIMAL(18,2) NULL,
    RateMax DECIMAL(18,2) NULL,
    RateUnit VARCHAR(20) NULL
);

INSERT INTO @Source (PositionCode, RateMin, RateMax, RateUnit)
VALUES
    (N'LECTURERADMINHOURS',21.39,32.55,N'Hourly'),
    (N'LECTURERTEACHINGHOURSQUALIFIEDUNQUALIFIED',38.46,58.58,N'Hourly'),
    (N'LECTURERHARDTOFILLCONSTRUCTIONENGINEERINGETCTEACHINGHOURS',51.21,70.21,N'Hourly'),
    (N'ASSESSOR',44.84,70.21,N'Hourly'),
    (N'CAREERSADVISOREMPLOYABILITYTUTOR',32.09,41.08,N'Hourly'),
    (N'STUDENTPROGRESSIONADVISORSPA',25.71,42.08,N'Hourly'),
    (N'ATTENDANCECOORDINATORADMINISTRATOR',21.88,35.33,N'Hourly'),
    (N'TECHNICIANINCLHIGHER',32.09,44.51,N'Hourly'),
    (N'ADMINISTRATOR',21.88,35.33,N'Hourly'),
    (N'FINANCEASSISTANT',23.15,37.63,N'Hourly'),
    (N'INVIGILATORSENROLMENT',21.49,29.06,N'Hourly'),
    (N'RECEPTIONIST',21.87,36.48,N'Hourly'),
    (N'SENIORADMINISTRATOR',32.08,38.78,N'Hourly'),
    (N'HRADMIN',24.44,37.63,N'Hourly'),
    (N'SENIORFINANCEHRADMINISTRATOR',NULL,NULL,NULL),
    (N'LEARNINGSUPPORTASSISTANTLSASLA',21.49,29.36,N'Hourly'),
    (N'LEARNINGCARESUPPORTASSISTANT',24.44,32.06,N'Hourly'),
    (N'EXAMSACCESSARRANGEMENTASSESSOR',51.21,71.5,N'Hourly'),
    (N'COMMUNICATIONSUPPORTWORKER',44.84,65.69,N'Hourly'),
    (N'SENDLECTURERSPLDPMLD',50.92,71.5,N'Hourly'),
    (N'MEDICALLEAD',76.7,83.12,N'Hourly'),
    (N'EHCPTRANSITIONCOORDINATOR',29.55,42.08,N'Hourly'),
    (N'ASLADMIN',25.71,39.78,N'Hourly'),
    (N'121TUTOR',38.45,53.9,N'Hourly'),
    (N'PCAHCA',25.71,42.08,N'Hourly'),
    (N'SENDADMINISTRATORSPECIALIST',32.08,45.63,N'Hourly'),
    (N'OCPSPEECHANDLANGUAGE',44.84,71.5,N'Hourly'),
    (N'COUNSELLOR',32.08,53.9,N'Hourly'),
    (N'COURSETEAMLEADER',457.58,550,N'Daily'),
    (N'SECTIONMANAGER',520.48,610,N'Daily'),
    (N'HEADDEPUTYHEAD',588.26,660,N'Daily'),
    (N'VICEPRINCIPALDIRECTOR',653.48,760,N'Daily');

BEGIN TRY
    BEGIN TRANSACTION;

    IF EXISTS
    (
        SELECT 1 FROM @Source S
        WHERE (SELECT COUNT(*) FROM staffing.Position P
               WHERE P.PositionCode = S.PositionCode) <> 1
    )
        THROW 51202, 'Missing or ambiguous PositionCode in PositionRate seed.', 1;

    INSERT INTO staffing.PositionRate
    (
        PositionId,
        InternalRateMin, InternalRateMax, InternalRateUnit,
        ExternalRateMin, ExternalRateMax, ExternalRateUnit,
        InternalRatesAreProvisional, ExternalRatesAreProvisional
    )
    SELECT
        P.PositionId,
        S.RateMin, S.RateMax, S.RateUnit,
        S.RateMin, S.RateMax, S.RateUnit,
        1, 1
    FROM @Source S
    INNER JOIN staffing.Position P ON P.PositionCode = S.PositionCode
    WHERE NOT EXISTS
    (
        SELECT 1 FROM staffing.PositionRate T WITH (UPDLOCK, HOLDLOCK)
        WHERE T.PositionId = P.PositionId
    );

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
