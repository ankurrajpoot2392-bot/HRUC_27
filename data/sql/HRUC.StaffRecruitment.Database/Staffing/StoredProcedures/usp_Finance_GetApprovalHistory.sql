CREATE PROCEDURE [staffing].[usp_Finance_GetApprovalHistory]
(
    @StaffingRequestId BIGINT
)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        sh.[StaffingRequestStatusHistoryId],
        s.[StatusName]              AS DecisionCode,
        sh.[Comments]               AS DecisionReason,
        sh.[ApprovedFrom]           AS ApprovedFromDate,
        sh.[ApprovedTo]             AS ApprovedToDate,
        sh.[ApprovedExtensionFromDate],
        sh.[ApprovedExtensionToDate],
        sh.[ChangedUtc]             AS DecisionUtc,
        sp.[DisplayName]            AS ReviewerName,
        sh.[ChangedByPrincipalId]   AS ReviewerPrincipalId,
        sh.[AttachmentPath]         AS AttachmentPath
    FROM [staffing].[StaffingRequestStatusHistory] sh WITH (NOLOCK)
    INNER JOIN [staffing].[Status] s WITH (NOLOCK)
        ON sh.[StatusId] = s.[StatusId]
    LEFT JOIN [security].[SecurityPrincipal] sp WITH (NOLOCK)
        ON sh.[ChangedByPrincipalId] = sp.[SecurityPrincipalId]
    WHERE sh.[StaffingRequestId] = @StaffingRequestId
     -- AND s.[StatusCode] IN ('APPROVED', 'RETURNED', 'REJECTED', 'OUTOFBUDGET')
    ORDER BY sh.[StaffingRequestStatusHistoryId] DESC;

END;
GO
