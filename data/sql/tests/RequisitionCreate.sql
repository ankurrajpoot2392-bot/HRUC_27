SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @StatusId INT = (SELECT TOP (1) StatusId FROM staffing.Status WHERE IsActive = 1 ORDER BY StatusId);
DECLARE @PositionId INT = (SELECT TOP (1) PositionId FROM staffing.Position WHERE IsActive = 1 ORDER BY PositionId);
DECLARE @ReasonId INT = (SELECT TOP (1) ReasonId FROM staffing.Reason WHERE IsActive = 1 ORDER BY ReasonId);
DECLARE @SmokeLegacyId INT = -2147483648;
DECLARE @Comments NVARCHAR(MAX) = REPLICATE(CAST(N'x' AS NVARCHAR(MAX)), 1200);
DECLARE @SubmittedUtc DATETIME2(3) = '2026-01-02T03:04:05.000';

IF @StatusId IS NULL OR @PositionId IS NULL OR @ReasonId IS NULL
    THROW 51000, 'Smoke test requires seeded status, position, and reason rows.', 1;

WHILE EXISTS (SELECT 1 FROM staffing.StaffingRequest WHERE LegacyRequestId = @SmokeLegacyId)
    SET @SmokeLegacyId += 1;

DECLARE @Created TABLE (StaffingRequestId BIGINT NOT NULL, RequestNumber NVARCHAR(20) NOT NULL);

BEGIN TRY
    BEGIN TRANSACTION;

    INSERT INTO @Created
    EXEC staffing.usp_Requisition_Create
        @StatusId = @StatusId,
        @PositionId = @PositionId,
        @ReasonId = @ReasonId,
        @EstablishmentNumber = N'SMOKE-1',
        @RequestDetails = N'Smoke test details',
        @OtherReason = N'Smoke test reason',
        @Comments = @Comments,
        @SubmittedUtc = @SubmittedUtc;

    INSERT INTO @Created
    EXEC staffing.usp_Requisition_Create
        @StatusId = @StatusId,
        @PositionId = @PositionId,
        @ReasonId = @ReasonId,
        @EstablishmentNumber = N'SMOKE-2';

    -- Exercise the procedure name currently called by the API.
    INSERT INTO @Created
    EXEC staffing.usp_Requisition_Create_AS_Dev
        @LegacyRequestId = @SmokeLegacyId,
        @StatusId = @StatusId,
        @PositionId = @PositionId,
        @ReasonId = @ReasonId,
        @EstablishmentNumber = N'SMOKE-3',
        @JobTitle = N'Smoke test title',
        @AgencyName = N'Smoke test agency',
        @AuthorisedBy = N'Smoke test approver',
        @Comments = N'Smoke test API comments';

    IF (SELECT COUNT(*) FROM @Created) <> 3
        THROW 51001, 'Expected three procedure results.', 1;

    IF (SELECT COUNT(DISTINCT StaffingRequestId) FROM @Created) <> 3
       OR (SELECT COUNT(DISTINCT RequestNumber) FROM @Created) <> 3
        THROW 51002, 'Request IDs and request numbers must be distinct.', 1;

    IF EXISTS
    (
        SELECT 1 FROM @Created AS C
        INNER JOIN staffing.StaffingRequest AS R ON R.StaffingRequestId = C.StaffingRequestId
        WHERE R.RequestNumber <> C.RequestNumber
           OR C.RequestNumber NOT LIKE N'TSR-%'
    )
        THROW 51003, 'Stored and returned request numbers must agree.', 1;

    IF (SELECT COUNT(*) FROM staffing.StaffingRequest AS R
        INNER JOIN @Created AS C ON C.StaffingRequestId = R.StaffingRequestId
        WHERE R.LegacyRequestId IS NULL) <> 2
        THROW 51004, 'Multiple new requests must allow null legacy IDs.', 1;

    IF NOT EXISTS
    (
        SELECT 1 FROM staffing.StaffingRequest AS R
        INNER JOIN @Created AS C ON C.StaffingRequestId = R.StaffingRequestId
        WHERE R.EstablishmentNumber = N'SMOKE-3'
          AND R.LegacyRequestId = @SmokeLegacyId
          AND R.JobTitle = N'Smoke test title'
          AND R.AgencyName = N'Smoke test agency'
          AND R.AuthorisedBy = N'Smoke test approver'
    )
        THROW 51005, 'Legacy ID or API fields were not preserved.', 1;

    IF NOT EXISTS
    (
        SELECT 1 FROM staffing.StaffingRequest AS R
        INNER JOIN @Created AS C ON C.StaffingRequestId = R.StaffingRequestId
        WHERE R.EstablishmentNumber = N'SMOKE-1'
          AND R.OtherReason = N'Smoke test reason'
          AND R.Comments = @Comments
          AND R.RequestDetails = N'Smoke test details'
          AND R.SubmittedUtc = @SubmittedUtc
          AND R.AgencyName = N'Reed'
    )
        THROW 51006, 'Reason, comments, supplied timestamp, details, or agency default is incorrect.', 1;

    IF (SELECT COUNT(*) FROM staffing.StaffingRequestStatusHistory AS H
        INNER JOIN @Created AS C ON C.StaffingRequestId = H.StaffingRequestId
        WHERE H.StatusId = @StatusId) <> 3
        THROW 51007, 'Each request must have an initial status history entry.', 1;

    IF NOT EXISTS
    (
        SELECT 1 FROM staffing.StaffingRequestStatusHistory AS H
        INNER JOIN staffing.StaffingRequest AS R ON R.StaffingRequestId = H.StaffingRequestId
        INNER JOIN @Created AS C ON C.StaffingRequestId = R.StaffingRequestId
        WHERE R.EstablishmentNumber = N'SMOKE-1' AND DATALENGTH(H.Comments) = 2000
    )
        THROW 51008, 'Status history must contain a 1000-character comment summary.', 1;

    ROLLBACK TRANSACTION;
    PRINT 'Requisition create smoke checks passed; test rows rolled back.';
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0
        ROLLBACK TRANSACTION;
    THROW;
END CATCH;
