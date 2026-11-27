/*
    HRUC Platform Database - Post Deployment
    ----------------------------------------
    Seed order matters because mapping/reference rows depend on parent rows.
*/

:r .\Seed\01_SecurityPrincipal.sql
:r .\Seed\02_Role.sql
:r .\Seed\03_Permission.sql
:r .\Seed\04_PrincipalRole.sql
:r .\Seed\05_RolePermission.sql

:r .\Seed\10_StaffCategory.sql
:r .\Seed\11_Department.sql
:r .\Seed\12_Reason.sql
:r .\Seed\13_CostCentre.sql
:r .\Seed\14_Status.sql
:r .\Seed\17_Location.sql

:r .\Seed\19_JobTitle.sql
:r .\Seed\20_TypeOfStaff.sql

:r .\Seed\16_Position.sql
:r .\Seed\18_LocationDepartmentCostCentre.sql

:r .\Seed\15_EstablishmentNumber.sql

:r .\Seed\21_Configuration.sql
:r .\Seed\22_Template.sql

:r .\Migration\13_CostCentre.sql

:r .\Seed\23_ResponsibilityType.sql
:r .\Seed\24_LDCCResponsibilityAssignment.sql


:r .\Seed\26_PositionRate.sql
:r .\Seed\27_EstablishmentRateCardMapping.sql