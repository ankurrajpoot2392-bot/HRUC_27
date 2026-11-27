
PRINT 'Seeding staffing.Position';

;WITH SourcePositions AS
(
    SELECT
        v.[PositionCode],
        v.[PositionName],
        v.[JobGroup],
        v.[InternalRateMin],
        v.[InternalRateMax],
        v.[InternalRateUnit],
        v.[ExternalRateMin],
        v.[ExternalRateMax],
        v.[ExternalRateUnit],
        v.[StaffCategoryId],
        v.[IsActive]
    FROM
    (
        VALUES
        -- Academic
        ('LECTURERADMINHOURS', N'Lecturer Admin Hours',
         'Academic', 21.39, 32.55, 'Hourly', 21.39, 32.55, 'Hourly', NULL, 1),

        ('LECTURERTEACHINGHOURSQUALIFIEDUNQUALIFIED', N'Lecturer Teaching Hours (Qualified & unqualified)',
         'Academic', 38.46, 58.58, 'Hourly', 38.46, 58.58, 'Hourly', NULL, 1),

        ('LECTURERHARDTOFILLCONSTRUCTIONENGINEERINGETCTEACHINGHOURS', N'Lecturer Hard to Fill (Construction & Engineering etc) - Teaching Hours',
         'Academic', 51.21, 70.21, 'Hourly', 51.21, 70.21, 'Hourly', NULL, 1),

        ('ASSESSOR', N'Assessor',
         'Academic', 44.84, 70.21, 'Hourly', 44.84, 70.21, 'Hourly', NULL, 1),

        ('CAREERSADVISOREMPLOYABILITYTUTOR', N'Careers Advisor / Employability Tutor',
         'Academic', 32.09, 41.08, 'Hourly', 32.09, 41.08, 'Hourly', NULL, 1),

        ('STUDENTPROGRESSIONADVISORSPA', N'Student Progression Advisor (SPA)',
         'Academic', 25.71, 42.08, 'Hourly', 25.71, 42.08, 'Hourly', NULL, 1),

        ('ATTENDANCECOORDINATORADMINISTRATOR', N'Attendance Co-Ordinator/Administrator',
         'Academic', 21.88, 35.33, 'Hourly', 21.88, 35.33, 'Hourly', NULL, 1),

        ('TECHNICIANINCLHIGHER', N'Technician (incl. Higher)',
         'Academic', 32.09, 44.51, 'Hourly', 32.09, 44.51, 'Hourly', NULL, 1),

        -- Corporate Services
        ('ADMINISTRATOR', N'Administrator',
         'Corporate Services', 21.88, 35.33, 'Hourly', 21.88, 35.33, 'Hourly', NULL, 1),

        ('FINANCEASSISTANT', N'Finance Assistant',
         'Corporate Services', 23.15, 37.63, 'Hourly', 23.15, 37.63, 'Hourly', NULL, 1),

        ('INVIGILATORSENROLMENT', N'Invigilator''s & Enrolment',
         'Corporate Services', 21.49, 29.06, 'Hourly', 21.49, 29.06, 'Hourly', NULL, 1),

        ('RECEPTIONIST', N'Receptionist',
         'Corporate Services', 21.87, 36.48, 'Hourly', 21.87, 36.48, 'Hourly', NULL, 1),

        ('SENIORADMINISTRATOR', N'Senior Administrator',
         'Corporate Services', 32.08, 38.78, 'Hourly', 32.08, 38.78, 'Hourly', NULL, 1),

        ('HRADMIN', N'HR Admin',
         'Corporate Services', 24.44, 37.63, 'Hourly', 24.44, 37.63, 'Hourly', NULL, 1),

        ('SENIORFINANCEHRADMINISTRATOR', N'Senior Finance & HR Administrator',
         'Corporate Services', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1),

        -- SEND / Pastoral
        ('LEARNINGSUPPORTASSISTANTLSASLA', N'Learning Support Assistant (LSA/SLA)',
         'SEND / Pastoral', 21.49, 29.36, 'Hourly', 21.49, 29.36, 'Hourly', NULL, 1),

        ('LEARNINGCARESUPPORTASSISTANT', N'Learning Care Support Assistant',
         'SEND / Pastoral', 24.44, 32.06, 'Hourly', 24.44, 32.06, 'Hourly', NULL, 1),

        ('EXAMSACCESSARRANGEMENTASSESSOR', N'Exams Access Arrangement Assessor',
         'SEND / Pastoral', 51.21, 71.50, 'Hourly', 51.21, 71.50, 'Hourly', NULL, 1),

        ('COMMUNICATIONSUPPORTWORKER', N'Communication Support Worker',
         'SEND / Pastoral', 44.84, 65.69, 'Hourly', 44.84, 65.69, 'Hourly', NULL, 1),

        ('SENDLECTURERSPLDPMLD', N'SEND Lecturer (SPLD / PMLD)',
         'SEND / Pastoral', 50.92, 71.50, 'Hourly', 50.92, 71.50, 'Hourly', NULL, 1),

        ('MEDICALLEAD', N'Medical Lead',
         'SEND / Pastoral', 76.70, 83.12, 'Hourly', 76.70, 83.12, 'Hourly', NULL, 1),

        ('EHCPTRANSITIONCOORDINATOR', N'EHCP Transition Co-ordinator',
         'SEND / Pastoral', 29.55, 42.08, 'Hourly', 29.55, 42.08, 'Hourly', NULL, 1),

        ('ASLADMIN', N'ASL Admin',
         'SEND / Pastoral', 25.71, 39.78, 'Hourly', 25.71, 39.78, 'Hourly', NULL, 1),

        ('121TUTOR', N'1-2-1 tutor',
         'SEND / Pastoral', 38.45, 53.90, 'Hourly', 38.45, 53.90, 'Hourly', NULL, 1),

        ('PCAHCA', N'PCA/HCA',
         'SEND / Pastoral', 25.71, 42.08, 'Hourly', 25.71, 42.08, 'Hourly', NULL, 1),

        ('SENDADMINISTRATORSPECIALIST', N'SEND Administrator Specialist',
         'SEND / Pastoral', 32.08, 45.63, 'Hourly', 32.08, 45.63, 'Hourly', NULL, 1),

        ('OCPSPEECHANDLANGUAGE', N'OCP & Speech and Language',
         'SEND / Pastoral', 44.84, 71.50, 'Hourly', 44.84, 71.50, 'Hourly', NULL, 1),

        ('COUNSELLOR', N'Counsellor',
         'SEND / Pastoral', 32.08, 53.90, 'Hourly', 32.08, 53.90, 'Hourly', NULL, 1),

        -- Senior's and Interims
        ('COURSETEAMLEADER', N'Course Team Leader',
         'Senior''s and Interims', 457.58, 550.00, 'Daily', 457.58, 550.00, 'Daily', NULL, 1),

        ('SECTIONMANAGER', N'Section Manager',
         'Senior''s and Interims', 520.48, 610.00, 'Daily', 520.48, 610.00, 'Daily', NULL, 1),

        ('HEADDEPUTYHEAD', N'Head/Deputy head',
         'Senior''s and Interims', 588.26, 660.00, 'Daily', 588.26, 660.00, 'Daily', NULL, 1),

        ('VICEPRINCIPALDIRECTOR', N'Vice principal / Director',
         'Senior''s and Interims', 653.48, 760.00, 'Daily', 653.48, 760.00, 'Daily', NULL, 1)

    ) v
    (
        [PositionCode],
        [PositionName],
        [JobGroup],
        [InternalRateMin],
        [InternalRateMax],
        [InternalRateUnit],
        [ExternalRateMin],
        [ExternalRateMax],
        [ExternalRateUnit],
        [StaffCategoryId],
        [IsActive]
    )
)
MERGE [staffing].[Position] AS Target
USING SourcePositions AS Source
ON Target.[PositionCode] = Source.[PositionCode]

WHEN MATCHED THEN
    UPDATE SET
        [PositionName]     = Source.[PositionName],
        [JobGroup]         = Source.[JobGroup],
        [InternalRateMin]  = Source.[InternalRateMin],
        [InternalRateMax]  = Source.[InternalRateMax],
        [InternalRateUnit] = Source.[InternalRateUnit],
        [ExternalRateMin]  = Source.[ExternalRateMin],
        [ExternalRateMax]  = Source.[ExternalRateMax],
        [ExternalRateUnit] = Source.[ExternalRateUnit],
        [StaffCategoryId]  = Source.[StaffCategoryId],
        [IsActive]         = Source.[IsActive],
        [ModifiedUtc]      = SYSUTCDATETIME()

WHEN NOT MATCHED BY TARGET THEN
    INSERT
    (
        [PositionCode],
        [PositionName],
        [JobGroup],
        [InternalRateMin],
        [InternalRateMax],
        [InternalRateUnit],
        [ExternalRateMin],
        [ExternalRateMax],
        [ExternalRateUnit],
        [StaffCategoryId],
        [IsActive]
    )
    VALUES
    (
        Source.[PositionCode],
        Source.[PositionName],
        Source.[JobGroup],
        Source.[InternalRateMin],
        Source.[InternalRateMax],
        Source.[InternalRateUnit],
        Source.[ExternalRateMin],
        Source.[ExternalRateMax],
        Source.[ExternalRateUnit],
        Source.[StaffCategoryId],
        Source.[IsActive]
    );
GO
