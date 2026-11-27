CREATE PROCEDURE [staffing].[usp_GetAllLookupData]
(
        @EntraDepartment   NVARCHAR(250) = NULL,
        @IncludeAllDepartments BIT = 0
)
AS
BEGIN
        SET NOCOUNT ON;

        -- 1: Staff Categories
        SELECT
                StaffCategoryId,
                StaffCategoryCode,
                StaffCategoryName
        FROM   [staffing].[StaffCategory]
        WHERE  IsActive = 1
        ORDER BY StaffCategoryName;

        -- 2: Reasons
        -- Includes Establishment Number Prefix Description
        SELECT
                ReasonId,
                ReasonCode,
                ReasonName,
                ReasonPrefix,
                EstablishmentNumberPrefix,
                EstablishmentNumberPrefixDescription
        FROM   [staffing].[Reason]
        WHERE  IsActive = 1
        ORDER BY ReasonName;

        -- 3: Positions
        SELECT
                PositionId,
                PositionCode,
                PositionName,
                JobGroup,
                StaffCategoryId
        FROM   [staffing].[Position]
        WHERE  IsActive = 1
        ORDER BY PositionName;

        -- 4: Establishment Numbers
        SELECT
                E.EstablishmentNumberId,
                E.EstablishmentNumber,
                E.JobTitle,
                E.Description,
                COALESCE(D.DepartmentName, N'NA') AS Department,
                M.DepartmentId,
                M.CostCentreId
        FROM   [staffing].[EstablishmentNumber] AS E
        LEFT JOIN [staffing].[LocationDepartmentCostCentre] AS M
                ON M.LocationDepartmentCostCentreId = E.LocationDepartmentCostCentreId
        LEFT JOIN [staffing].[Department] AS D
                ON D.DepartmentId = M.DepartmentId
        WHERE  E.IsActive = 1
            AND ISNULL(E.EstablishmentNumber, '') <> ''
        ORDER BY E.EstablishmentNumber;

        -- 5: Departments
        -- Cross Department Requester: return all active departments
        IF @IncludeAllDepartments = 1
        BEGIN
                SELECT
                        DepartmentId,
                        DepartmentCode,
                        DepartmentName
                FROM   [staffing].[Department]
                WHERE  IsActive = 1
                ORDER BY DepartmentName;
        END
        ELSE IF @EntraDepartment IS NOT NULL
                AND EXISTS
                (
                        SELECT 1
                        FROM   [staffing].[Department]
                        WHERE  IsActive = 1
                            AND LOWER(LTRIM(RTRIM(DepartmentName))) =
                                    LOWER(LTRIM(RTRIM(@EntraDepartment)))
                )
        BEGIN
                -- Normal Requester: return matching department
                SELECT
                        DepartmentId,
                        DepartmentCode,
                        DepartmentName
                FROM   [staffing].[Department]
                WHERE  IsActive = 1
                    AND LOWER(LTRIM(RTRIM(DepartmentName))) =
                            LOWER(LTRIM(RTRIM(@EntraDepartment)))
                ORDER BY DepartmentName;
        END
        ELSE
        BEGIN
                -- Existing fallback
                SELECT
                        DepartmentId,
                        DepartmentCode,
                        DepartmentName
                FROM   [staffing].[Department]
                WHERE  IsActive = 1
                    AND DepartmentCode = 'UC_ENGME';
        END;

        -- 6: Cost Centres
        SELECT
                CostCentreId,
                ''   AS College,
                CostCentreName AS JobCategory,
                CostCentreCode AS CostCentre,
                ''   AS SupplyType
        FROM   [staffing].[CostCentre]
        WHERE  IsActive = 1
        ORDER BY CostCentre;

        -- 7: Location-Department-CostCentre mapping
        SELECT
                M.DepartmentId,
                M.CostCentreId,
                L.LocationCode,
                L.LocationName AS CollegeName
        FROM   [staffing].[LocationDepartmentCostCentre] AS M
        INNER JOIN [staffing].[Location] AS L
                ON L.LocationId = M.LocationId
        WHERE  L.IsActive = 1
        ORDER BY M.DepartmentId, M.CostCentreId;

        -- 8: Finance-actionable statuses (standard + extension)
        SELECT
                StatusId,
                StatusCode,
                StatusName
        FROM   [staffing].[Status]
        WHERE  IsActive = 1
            AND StatusCode IN (
                'APPROVED',
                'RETURNED',
                'REJECTED',
                'OUTOFBUDGET',
                'EXTNSAPPROVED',
                'EXTNSREJECTED'
            )
        ORDER BY StatusId;

        -- 9: Active tooltips
        SELECT
                SUBSTRING(
                        ConfigurationKey,
                        LEN(N'NewStaffingRequest') + 2,
                        200
                ) AS FieldKey,
                ConfigurationValue AS TooltipText
        FROM   [config].[Configuration]
        WHERE  ApplicationName = N'AgencyStaffing'
            AND Environment    = N'All'
            AND Category       = N'RequestFormTooltip'
            AND IsActive       = 1
            AND LEFT(
                        ConfigurationKey,
                        LEN(N'NewStaffingRequest') + 1
                    ) = N'NewStaffingRequest.'
        ORDER BY ConfigurationKey;

END;
GO
