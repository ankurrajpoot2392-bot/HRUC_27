CREATE PROCEDURE [staffing].[usp_Requisition_SubmitExtension]
(
    @StaffingRequestId      BIGINT,
    @RequesterPrincipalId   INT,
    @ExtensionFromDate      DATE = NULL,
    @ExtensionToDate        DATE = NULL
)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @CurrentStatusCode  VARCHAR(100);
    DECLARE @CurrentRequesterId INT;

    SELECT
        @CurrentStatusCode  = s.StatusCode,
        @CurrentRequesterId = r.RequesterPrincipalId
    FROM   [staffing].[StaffingRequest] r WITH(NOLOCK)
    INNER JOIN [staffing].[Status] s WITH(NOLOCK)
        ON r.StatusId = s.StatusId
    WHERE  r.StaffingRequestId = @StaffingRequestId;

    IF @CurrentStatusCode IS NULL
        THROW 50010, 'Staffing request not found.', 1;

    IF @CurrentStatusCode != 'APPROVED'
        THROW 50011, 'Extension can only be submitted for requests in Approved status.', 1;

    IF @CurrentRequesterId != @RequesterPrincipalId
        THROW 50012, 'You are not authorised to submit an extension for this request.', 1;

    DECLARE @NewStatusId INT;
    SELECT  @NewStatusId = StatusId
    FROM    [staffing].[Status]
    WHERE   StatusCode = 'EXTNSSUBMITTED'
        AND IsActive   = 1;

    IF @NewStatusId IS NULL
        THROW 50013, 'Extension Submitted status not found or is inactive.', 1;

    DECLARE @HistoryId BIGINT;

    BEGIN TRANSACTION;
    BEGIN TRY

        -- Update request status and store proposed extension dates
        UPDATE [staffing].[StaffingRequest]
        SET    StatusId          = @NewStatusId,
               ExtensionFromDate = @ExtensionFromDate,
               ExtensionToDate   = @ExtensionToDate,
               ModifiedUtc       = SYSUTCDATETIME()
        WHERE  StaffingRequestId = @StaffingRequestId;

        IF @@ROWCOUNT = 0
            THROW 50014, 'Failed to update staffing request.', 1;


			
        INSERT INTO [staffing].[StaffingRequestStatusHistory]
        (
            StaffingRequestId,
            StatusId,
            ChangedByPrincipalId,
            ApprovedFrom,
            ApprovedTo,
            ChangedUtc
        )
        VALUES
        (
            @StaffingRequestId,
            @NewStatusId,
            @RequesterPrincipalId,
             CAST((SELECT TOP 1 ApprovedFrom FROM [staffing].[StaffingRequestStatusHistory]
                WHERE StaffingRequestId = @StaffingRequestId ORDER BY StaffingRequestStatusHistoryId DESC) AS DATETIME2(3)),
             CAST((SELECT TOP 1 ApprovedTo   FROM [staffing].[StaffingRequestStatusHistory]
                WHERE StaffingRequestId = @StaffingRequestId ORDER BY StaffingRequestStatusHistoryId DESC) AS DATETIME2(3)),
            GETUTCDATE()
        );

        SET @HistoryId = SCOPE_IDENTITY();

        COMMIT TRANSACTION;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH;

    SELECT
        @HistoryId AS StaffingRequestStatusHistoryId,
        r.RequesterPrincipalId,
        COALESCE(r.RequestNumber,
            'TSR-' + RIGHT('00000' + CAST(@StaffingRequestId AS VARCHAR(10)), 5)
        ) AS RequestDisplayId,
        sp.PrincipalName AS RequesterEmail,
        sp.DisplayName   AS RequesterName,
        NULL             AS HRUCCode,
        NULL             AS HRUCCodes
    FROM   [staffing].[StaffingRequest] r
    INNER JOIN [security].[SecurityPrincipal] sp WITH(NOLOCK)
        ON r.RequesterPrincipalId = sp.SecurityPrincipalId
    WHERE  r.StaffingRequestId = @StaffingRequestId;

END;
GO
