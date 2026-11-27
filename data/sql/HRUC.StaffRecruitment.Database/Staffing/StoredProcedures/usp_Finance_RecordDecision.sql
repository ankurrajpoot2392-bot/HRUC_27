CREATE PROCEDURE [staffing].[usp_Finance_RecordDecision]
(
    @StaffingRequestId       BIGINT,
    @ReviewerPrincipalId     INT,
    @DecisionCode            VARCHAR(100),                   -- APPROVE | RETURN | REJECT | OUT_OF_BUDGET | EXTNS_APPROVE | EXTNS_REJECT
    @FinanceNote             NVARCHAR(MAX) = NULL,           -- internal note (stored when no DecisionReason)
    @DecisionReason          NVARCHAR(MAX) = NULL,           -- reason for RETURN / REJECT / EXTNS_REJECT (shown to requester)
    @ApprovedFromDate        DATE         = NULL,            -- required when APPROVE or EXTNS_APPROVE
    @ApprovedToDate          DATE         = NULL,            -- required when APPROVE or EXTNS_APPROVE
    @AttachmentPath          NVARCHAR(MAX) = NULL
)
AS
BEGIN
    SET NOCOUNT ON;

    -- Map Finance decision code to the target StatusCode in [staffing].[Status]
    DECLARE @TargetStatusCode VARCHAR(100) = CASE UPPER(@DecisionCode)
            WHEN 'APPROVE'               THEN 'APPROVED'
            WHEN 'RETURN'                THEN 'RETURNED'
            WHEN 'REJECT'                THEN 'REJECTED'
            WHEN 'OUT_OF_BUDGET'         THEN 'OUTOFBUDGET'
            WHEN 'EXTNS_APPROVE'         THEN 'EXTNSAPPROVED'
            WHEN 'EXTNS_REJECT'          THEN 'EXTNSREJECTED'
            ELSE NULL
    END;

    IF @TargetStatusCode IS NULL
        THROW 50001, 'Invalid DecisionCode. Must be APPROVE, RETURN, REJECT, OUT_OF_BUDGET, EXTNS_APPROVE, or EXTNS_REJECT.', 1;

    -- Resolve StatusId
    DECLARE @NewStatusId INT;
    SELECT     @NewStatusId = StatusId
    FROM       [staffing].[Status]
    WHERE      StatusCode = @TargetStatusCode
        AND    IsActive   = 1;

    IF @NewStatusId IS NULL
        THROW 50002, 'Target status not found or is inactive.', 1;

    -- %% HRUC Code generation (APPROVE only) %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
    DECLARE @FirstHRUCCode     NVARCHAR(20)  = NULL;
    DECLARE @HRUCCodesCSV      NVARCHAR(MAX) = NULL;
    DECLARE @JobCount  INT = 1;
    DECLARE @StartSequence     INT;
    DECLARE @Prefix            NVARCHAR(20)  = N'HRUC';   -- default prefix

    -- Table variable to hold all generated codes for this approval
    DECLARE @GeneratedCodes TABLE (Sequence INT NOT NULL, HRUCCode NVARCHAR(20) NOT NULL);

    IF UPPER(@DecisionCode) = 'APPROVE'
    BEGIN
        -- Read the requested staff quantity from the request
        SELECT @JobCount = ISNULL(JobCount, 1)
        FROM       [staffing].[StaffingRequest]
        WHERE      StaffingRequestId = @StaffingRequestId;

        IF @JobCount < 1 SET @JobCount = 1;

        -- Read ReasonCode + ReasonPrefix to build the per-reason counter key
        DECLARE @ReasonCode   VARCHAR(100);
        DECLARE @CounterKey   VARCHAR(200);

        SELECT TOP 1
                @ReasonCode = R.ReasonCode,
                @Prefix     = ISNULL(R.ReasonPrefix, N'OTH')
        FROM   [staffing].[StaffingRequest] AS SR
        INNER JOIN [staffing].[Reason] AS R ON SR.ReasonId = R.ReasonId
        WHERE  SR.StaffingRequestId = @StaffingRequestId;

        SET @CounterKey = 'HRUCCodeCounter_' + ISNULL(@ReasonCode, 'OTHER');

        -- Atomically claim @JobCount consecutive sequence numbers in one UPDATE.
        -- OUTPUT captures the value BEFORE the increment, so codes start at OldValue+1.
        DECLARE @Counter TABLE (Value INT NOT NULL);

        UPDATE [config].[Configuration] WITH (ROWLOCK, UPDLOCK)
        SET         ConfigurationValue = CAST(CAST(ConfigurationValue AS INT) + @JobCount AS NVARCHAR(MAX)),
                    ModifiedUtc        = SYSUTCDATETIME()
        OUTPUT CAST(deleted.ConfigurationValue AS INT) INTO @Counter (Value)
        WHERE       ApplicationName   = 'AgencyStaffing'
            AND     Category          = 'CodeGeneration'
            AND     ConfigurationKey  = @CounterKey
            AND     IsActive          = 1;

        SELECT @StartSequence = Value FROM @Counter;

        IF @StartSequence IS NULL
        BEGIN
            DECLARE @ErrMsg NVARCHAR(300) = N'HRUCCodeCounter configuration entry not found for key: ' + ISNULL(@CounterKey, N'UNKNOWN');
            THROW 50004, @ErrMsg, 1;
        END

        -- Generate one code per staff member (sequence 1 → @JobCount)
        DECLARE @i INT = 1;
        WHILE @i <= @JobCount
        BEGIN
            INSERT INTO @GeneratedCodes (Sequence, HRUCCode)
            VALUES (
                @i,
                @Prefix + RIGHT('000000' + CAST(@StartSequence + @i AS VARCHAR(20)), 6)
            );
            SET @i = @i + 1;
        END;

        SELECT @FirstHRUCCode = HRUCCode FROM @GeneratedCodes WHERE Sequence = 1;

        -- Build comma-separated list for the notification payload
        SELECT @HRUCCodesCSV = STRING_AGG(HRUCCode, ',  ') WITHIN GROUP (ORDER BY Sequence)
        FROM       @GeneratedCodes;
    END;

    -- %% Transaction %%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
    DECLARE @HistoryId BIGINT;

    BEGIN TRANSACTION;
    BEGIN TRY

        -- Update the request status (and HRUCCode = first code when approving;
        -- update denormalized extension dates when Finance approves an extension)
        UPDATE [staffing].[StaffingRequest]
        SET         StatusId                  = @NewStatusId,
                    HRUCCode                  = CASE WHEN @FirstHRUCCode IS NOT NULL THEN @FirstHRUCCode ELSE HRUCCode END,
                    ExtensionFromDate         = CASE WHEN UPPER(@DecisionCode) = 'EXTNS_APPROVE' THEN @ApprovedFromDate ELSE ExtensionFromDate END,
                    ExtensionToDate           = CASE WHEN UPPER(@DecisionCode) = 'EXTNS_APPROVE' THEN @ApprovedToDate   ELSE ExtensionToDate   END,
                    ModifiedUtc               = SYSUTCDATETIME()
        WHERE       StaffingRequestId = @StaffingRequestId;

        IF @@ROWCOUNT = 0
            THROW 50003, 'Staffing request not found.', 1;

        -- Insert all generated codes into the junction table
        IF @FirstHRUCCode IS NOT NULL
        BEGIN
            INSERT INTO [staffing].[HRUCCode] ([StaffingRequestId], [HRUCCode])
            SELECT @StaffingRequestId, HRUCCode
            FROM       @GeneratedCodes;
        END;

        -- Record the status change in history
        INSERT INTO [staffing].[StaffingRequestStatusHistory]
        (
            StaffingRequestId,
            StatusId,
            ChangedByPrincipalId,
            Comments,
            ApprovedFrom,
            ApprovedTo,
            ApprovedExtensionFromDate,
            ApprovedExtensionToDate,
            [AttachmentPath], [ChangedUtc]
        )
        VALUES
        (
            @StaffingRequestId,
            @NewStatusId,
            @ReviewerPrincipalId,
            LEFT(COALESCE(@DecisionReason, @FinanceNote), 1000),
            CASE WHEN UPPER(@DecisionCode) = 'EXTNS_APPROVE'
                 THEN CAST((SELECT TOP 1 ApprovedFrom FROM [staffing].[StaffingRequestStatusHistory]
                            WHERE StaffingRequestId = @StaffingRequestId
                            ORDER BY StaffingRequestStatusHistoryId DESC) AS DATETIME2(3))
                 ELSE CAST(@ApprovedFromDate AS DATETIME2(3)) END,
            CASE WHEN UPPER(@DecisionCode) = 'EXTNS_APPROVE'
                 THEN CAST((SELECT TOP 1 ApprovedTo FROM [staffing].[StaffingRequestStatusHistory]
                            WHERE StaffingRequestId = @StaffingRequestId
                            ORDER BY StaffingRequestStatusHistoryId DESC) AS DATETIME2(3))
                 ELSE CAST(@ApprovedToDate AS DATETIME2(3)) END,
            CASE WHEN UPPER(@DecisionCode) = 'EXTNS_APPROVE' THEN @ApprovedFromDate ELSE NULL END,
            CASE WHEN UPPER(@DecisionCode) = 'EXTNS_APPROVE' THEN @ApprovedToDate   ELSE NULL END,
            @AttachmentPath, GETUTCDATE()
        );

        SET @HistoryId = SCOPE_IDENTITY();

        COMMIT TRANSACTION;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH;

    -- Return the history ID + requester info + all generated HRUC codes
    SELECT
        @HistoryId            AS StaffingRequestStatusHistoryId,
        r.RequesterPrincipalId,
        COALESCE(r.RequestNumber,
            'TSR-' + RIGHT('00000' + CAST(@StaffingRequestId AS VARCHAR(10)), 5)
        ) AS RequestDisplayId,
        sp.PrincipalName AS RequesterEmail,
        sp.DisplayName   AS RequesterName,
        @FirstHRUCCode   AS HRUCCode,
        @HRUCCodesCSV    AS HRUCCodes
    FROM   [staffing].[StaffingRequest] r
    INNER JOIN [security].[SecurityPrincipal] sp WITH(NOLOCK)
        ON r.RequesterPrincipalId = sp.SecurityPrincipalId
    WHERE  r.StaffingRequestId = @StaffingRequestId;

END;
GO
