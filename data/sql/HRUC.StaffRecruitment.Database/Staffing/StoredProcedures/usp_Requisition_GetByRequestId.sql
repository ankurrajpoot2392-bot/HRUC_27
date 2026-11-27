CREATE PROCEDURE [staffing].[usp_Requisition_GetByRequestId]
(
    @StaffingRequestId INT,
    @RequesterPrincipalId INT
)
AS
BEGIN

    
    SELECT [StaffingRequestId]
      , r.RequestNumber as [LegacyRequestId]
      ,s.StatusName
      ,[RequesterPrincipalId]
	   ,p.DisplayName AS RequesterName
      ,c.StaffCategoryName
      ,po.PositionName
      ,po.JobGroup
      ,d.DepartmentName
      ,CASE WHEN LOWER(re.ReasonName)=LOWER('other') THEN re.ReasonName +' ( '+r.OtherReason +' )' else re.ReasonName end as ReasonName
      ,re.EstablishmentNumberPrefix
      ,re.EstablishmentNumberPrefixDescription
      ,cc.CostCentreCode as CostCode
      ,r.EstablishmentNumber
      ,[RequestDate]
      ,[CandidateName]
      ,[RequestDetails]
      ,[EstablishmentNumberComment]
      ,[WeeklyHours]
      ,r.[JobCount]
      ,[StartDate]
      ,[EndDate]
      ,[ManagerName]
      ,[IsUrgent]
      ,dbo.fn_UTCToUKTime(r.[SubmittedUtc]) as [SubmittedUtc]
      ,dbo.fn_UTCToUKTime(r.[CreatedUtc]) as [CreatedUtc]
      ,dbo.fn_UTCToUKTime(r.[ModifiedUtc]) as [ModifiedUtc]
	  ,r.[RequirementTerm]
      ,r.[JobTitle]
	  ,r.[AgencyName]
	  ,r.[Comments]
	  ,r.[AuthorisedBy]
	  ,r.[EstimatedCost]
	  ,r.RequestNumber
	  ,r.HRUCCode
	  ,(
	      SELECT STRING_AGG(hrc.HRUCCode, ', ') WITHIN GROUP (ORDER BY hrc.HRUCCodeId)
	      FROM [staffing].[HRUCCode] hrc WITH(NOLOCK)
	      WHERE hrc.StaffingRequestId = r.StaffingRequestId
	  ) AS HRUCCodes
	  ,loc.LocationCode
	  ,latestHistory.ApprovedFrom  AS HistoryApprovedFrom
	  ,latestHistory.ApprovedTo    AS HistoryApprovedTo
	  ,latestHistory.Comments      AS HistoryComments
	  ,CASE
				WHEN po.ExternalRateMin IS NOT NULL
				AND po.ExternalRateMax IS NOT NULL
				THEN CONCAT(
				'£', CAST(po.ExternalRateMin AS DECIMAL(18, 2)),
				' - £', CAST(po.ExternalRateMax AS DECIMAL(18, 2))
				)
				ELSE ''
			END AS ExternalRate
			,ISNULL(po.ExternalRateUnit, '') AS ExternalRateUnit
			,CASE
				WHEN po.InternalRateMin IS NOT NULL
				AND po.InternalRateMax IS NOT NULL
				THEN CONCAT(
				'£', CAST(po.InternalRateMin AS DECIMAL(18, 2)),
				' - £', CAST(po.InternalRateMax AS DECIMAL(18, 2))
				)
				ELSE ''
			END AS InternalRate

			,ISNULL(po.InternalRateUnit, '') AS InternalRateUnit
			,r.[ExtensionFromDate]
			,r.[ExtensionToDate]
  FROM [staffing].[StaffingRequest] AS r WITH(NOLOCK)
  INNER JOIN [security].SecurityPrincipal AS p WITH(NOLOCK)
	ON r.RequesterPrincipalId=p.SecurityPrincipalId
  INNER JOIN [staffing].[Status] AS s WITH(NOLOCK)
	ON r.StatusId=s.StatusId
  LEFT JOIN [staffing].[StaffCategory] as c WITH(NOLOCK)
	ON r.StaffCategoryId=c.StaffCategoryId
  INNER JOIN [staffing].[Position] as po WITH(NOLOCK)
	ON r.PositionId=po.PositionId
  INNER JOIN [staffing].[Department] as d WITH(NOLOCK)
	ON r.DepartmentId=d.DepartmentId
  INNER JOIN [staffing].[Reason] as re WITH(NOLOCK)
	ON r.ReasonId=re.ReasonId
  INNER JOIN [staffing].[CostCentre] cc WITH(NOLOCK)
	  ON r.CostCentreId=cc.CostCentreId
  LEFT JOIN [staffing].[LocationDepartmentCostCentre] ldcc WITH(NOLOCK)
	ON ldcc.DepartmentId=r.DepartmentId AND ldcc.CostCentreId=r.CostCentreId
  LEFT JOIN [staffing].[Location] loc WITH(NOLOCK)
	ON loc.LocationId=ldcc.LocationId AND loc.IsActive=1
  LEFT JOIN [staffing].[EstablishmentNumber] et WITH(NOLOCK)
	ON r.EstablishmentNumberId=et.EstablishmentNumberId
  OUTER APPLY (
      SELECT TOP 1 h.ApprovedFrom, h.ApprovedTo, h.Comments
      FROM [staffing].[StaffingRequestStatusHistory] h WITH(NOLOCK)
      WHERE h.StaffingRequestId = r.StaffingRequestId
      ORDER BY h.StaffingRequestStatusHistoryId DESC
  ) AS latestHistory
  WHERE StaffingRequestId=@StaffingRequestId 
  AND EXISTS
  (
      SELECT 1
      FROM [security].[SecurityPrincipal] AS caller
      WHERE caller.SecurityPrincipalId = @RequesterPrincipalId
        AND caller.IsActive = 1
        AND
        (
            -- Caller created this request.
            r.RequesterPrincipalId = caller.SecurityPrincipalId

            OR

            -- Caller has a role allowed to view other users' requests.
            EXISTS
            (
                SELECT 1
                FROM [security].[PrincipalRole] AS pr
                INNER JOIN [security].[Role] AS role
                    ON role.RoleId = pr.RoleId
                WHERE pr.SecurityPrincipalId = caller.SecurityPrincipalId
                  AND role.IsActive = 1
                  AND role.RoleCode IN
                  (
                      'STAFFING_FINANCE_BUSINESS_PARTNER',
                      'POD_REQUESTER',
                      'POD_VIEWER',
                      'ADMINISTRATOR',
                      'SUPER ADMINISTRATOR'
                  )
            )
        )
  )
         

END;