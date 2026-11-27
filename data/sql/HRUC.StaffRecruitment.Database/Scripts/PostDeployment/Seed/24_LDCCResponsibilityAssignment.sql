/*
 HRUC Temporary Staffing | LDCC responsibility-assignment DACPAC SEED v0.4
 SOURCE: "Cost Centres with Dept, College Mapping v1.0.xlsx" / sheet Cost Centre list_Phase2
 REQUIRES: DACPAC schema deployed and Seed/01_ResponsibilityType.sql executed first.

 PURPOSE
 - Populate staffing.LDCCResponsibilityAssignment for all EXISTING resolvable users.
 - Reuse existing staffing.LocationDepartmentCostCentre, staffing.ResponsibilityType,
   and security.SecurityPrincipal IDs. Never insert dummy principals.
 - Support manual identity fixes later: correct UPNs via migration / seed overrides
   and rerun this script safely. No existing assignment is updated or deleted.
 - Produce an exception report for people who are not yet resolvable.

 SOURCE COUNTS
 - 153 spreadsheet data rows; 152 distinct LDCC keys.
 - 593 populated responsibility cells, two of which contain two names.
 - 595 source person assignments after splitting those cells.
 - 4 "TBC" placeholders excluded; 14 entries lack a supplied matchable UPN.
 - 577 person rows carry a UPN matching the SUPPLIED SecurityPrincipal seed;
   575 distinct (LDCC, responsibility, UPN) combinations after deduplication.
   Actual inserted count depends on existing production data and active status.

 CAUTION
 - Source candidate UPNs derived from the existing SecurityPrincipal seed.
   Business validation may be required for some display-name aliases.
 - A cell listing two users with '/' is represented as two assignments, not
   an approval order or a requirement for both people to approve.
 - This script DOES NOT define approval workflow, authorisation or delegation.
 - `TBC` remains unresolved until the business supplies a real identity.

 TEMP TABLE COLLATION
 - VARCHAR/NVARCHAR #AssignmentSeed columns use COLLATE DATABASE_DEFAULT.
   This avoids Msg 468 when SQL Server/tempdb collation differs from the
   HRUC database collation. No permanent-table collation is changed.

 BEHAVIOUR
 - Inserts new active assignments only for LDCC/role/person keys NEVER seeded before.
 - Any matching historical row (including inactive/closed) blocks re-insertion.
   This prevents repeated DACPAC publishes from undoing manual deactivations.
 - Does not clear prior mappings or disable changed/removed personnel.
 - To replace a person, close/deactivate the old assignment in a controlled
   migration, then insert an assignment for a NEW person. To re-assign the
   *same* person after a gap, use an explicit separate migration.
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF OBJECT_ID(N'staffing.LocationDepartmentCostCentre', 'U') IS NULL
 OR OBJECT_ID(N'staffing.ResponsibilityType', 'U') IS NULL
 OR OBJECT_ID(N'staffing.LDCCResponsibilityAssignment', 'U') IS NULL
 OR OBJECT_ID(N'security.SecurityPrincipal', 'U') IS NULL
    THROW 52201, 'Missing required table. Deploy the additive responsibility model before this seed.', 1;

IF OBJECT_ID('tempdb..#AssignmentSeed') IS NOT NULL DROP TABLE #AssignmentSeed;
CREATE TABLE #AssignmentSeed (
    ExcelRow INT NOT NULL,
    CostSite VARCHAR(40) COLLATE DATABASE_DEFAULT NOT NULL,
    LocationCode INT NOT NULL,
    DepartmentCode VARCHAR(100) COLLATE DATABASE_DEFAULT NOT NULL,
    CostCentreCode VARCHAR(50) COLLATE DATABASE_DEFAULT NOT NULL,
    ResponsibilityCode VARCHAR(40) COLLATE DATABASE_DEFAULT NOT NULL,
    SourcePerson NVARCHAR(200) COLLATE DATABASE_DEFAULT NOT NULL,
    CandidateUPN NVARCHAR(320) COLLATE DATABASE_DEFAULT NULL
);

-- Source: one row PER PERSON, not per Excel cell. Preserve leading-zero CostCentreCode.
-- The candidate UPN can be corrected below without changing historical seed scripts.
INSERT INTO #AssignmentSeed
 (ExcelRow, CostSite, LocationCode, DepartmentCode, CostCentreCode,
  ResponsibilityCode, SourcePerson, CandidateUPN)
VALUES
    (4, '064-200', 200, 'HC_BDSHSC', '064', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (4, '064-200', 200, 'HC_BDSHSC', '064', 'HEAD_OF_SCHOOL', N'Ami Shaik', NULL),
    (4, '064-200', 200, 'HC_BDSHSC', '064', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (4, '064-200', 200, 'HC_BDSHSC', '064', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (5, '210-200', 200, 'HC_BDSHSC', '210', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (5, '210-200', 200, 'HC_BDSHSC', '210', 'HEAD_OF_SCHOOL', N'Ami Shaik', NULL),
    (5, '210-200', 200, 'HC_BDSHSC', '210', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (5, '210-200', 200, 'HC_BDSHSC', '210', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (6, '460-200', 200, 'HC_BDSHSC', '460', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (6, '460-200', 200, 'HC_BDSHSC', '460', 'HEAD_OF_SCHOOL', N'Steven Wilson', NULL),
    (6, '460-200', 200, 'HC_BDSHSC', '460', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (6, '460-200', 200, 'HC_BDSHSC', '460', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (7, '750-200', 200, 'HC_BDSHSC', '750', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (7, '750-200', 200, 'HC_BDSHSC', '750', 'HEAD_OF_SCHOOL', N'Ami Shaik', NULL),
    (7, '750-200', 200, 'HC_BDSHSC', '750', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (7, '750-200', 200, 'HC_BDSHSC', '750', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (8, '310-200', 200, 'HC_BHSB', '310', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (8, '310-200', 200, 'HC_BHSB', '310', 'HEAD_OF_SCHOOL', N'Jake Woods', N'jake.woods@hruc.ac.uk'),
    (8, '310-200', 200, 'HC_BHSB', '310', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (8, '310-200', 200, 'HC_BHSB', '310', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (9, '320-200', 200, 'HC_BHSB', '320', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (9, '320-200', 200, 'HC_BHSB', '320', 'HEAD_OF_SCHOOL', N'Jake Woods', N'jake.woods@hruc.ac.uk'),
    (9, '320-200', 200, 'HC_BHSB', '320', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (9, '320-200', 200, 'HC_BHSB', '320', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (10, '630-200', 200, 'HC_BHSB', '630', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (10, '630-200', 200, 'HC_BHSB', '630', 'HEAD_OF_SCHOOL', N'Jake Woods', N'jake.woods@hruc.ac.uk'),
    (10, '630-200', 200, 'HC_BHSB', '630', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (10, '630-200', 200, 'HC_BHSB', '630', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (11, '670-200', 200, 'HC_BHSB', '670', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (11, '670-200', 200, 'HC_BHSB', '670', 'HEAD_OF_SCHOOL', N'Jake Woods', N'jake.woods@hruc.ac.uk'),
    (11, '670-200', 200, 'HC_BHSB', '670', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (11, '670-200', 200, 'HC_BHSB', '670', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (12, '710-200', 200, 'HC_BHSB', '710', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (12, '710-200', 200, 'HC_BHSB', '710', 'HEAD_OF_SCHOOL', N'Jake Woods', N'jake.woods@hruc.ac.uk'),
    (12, '710-200', 200, 'HC_BHSB', '710', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (12, '710-200', 200, 'HC_BHSB', '710', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (13, '906-200', 200, 'HC_BHSB', '906', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (13, '906-200', 200, 'HC_BHSB', '906', 'HEAD_OF_SCHOOL', N'Jake Woods', N'jake.woods@hruc.ac.uk'),
    (13, '906-200', 200, 'HC_BHSB', '906', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (13, '906-200', 200, 'HC_BHSB', '906', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (14, '610-200', 200, 'HC_BHSB', '610', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (14, '610-200', 200, 'HC_BHSB', '610', 'HEAD_OF_SCHOOL', N'Jake Woods', N'jake.woods@hruc.ac.uk'),
    (14, '610-200', 200, 'HC_BHSB', '610', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (14, '610-200', 200, 'HC_BHSB', '610', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (15, '023-200', 200, 'HC_BHSB', '023', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (15, '023-200', 200, 'HC_BHSB', '023', 'HEAD_OF_SCHOOL', N'Jake Woods', N'jake.woods@hruc.ac.uk'),
    (15, '023-200', 200, 'HC_BHSB', '023', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (15, '023-200', 200, 'HC_BHSB', '023', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (16, '026-200', 200, 'HC_BHSB', '026', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (16, '026-200', 200, 'HC_BHSB', '026', 'HEAD_OF_SCHOOL', N'Jake Woods', N'jake.woods@hruc.ac.uk'),
    (16, '026-200', 200, 'HC_BHSB', '026', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (16, '026-200', 200, 'HC_BHSB', '026', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (17, '600-200', 200, 'HC_BHSB', '600', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (17, '600-200', 200, 'HC_BHSB', '600', 'HEAD_OF_SCHOOL', N'Jake Woods', N'jake.woods@hruc.ac.uk'),
    (17, '600-200', 200, 'HC_BHSB', '600', 'ASSISTANT_PRINCIPAL', N'Kelly Ocloo', N'kelly.ocloo@hruc.ac.uk'),
    (17, '600-200', 200, 'HC_BHSB', '600', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (18, '100-200', 200, 'HC_EEM', '100', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (18, '100-200', 200, 'HC_EEM', '100', 'HEAD_OF_SCHOOL', N'Therese Lorphevre', N'therese.lorphevre@hruc.ac.uk'),
    (18, '100-200', 200, 'HC_EEM', '100', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (18, '100-200', 200, 'HC_EEM', '100', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (19, '111-200', 200, 'HC_EEM', '111', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (19, '111-200', 200, 'HC_EEM', '111', 'HEAD_OF_SCHOOL', N'Therese Lorphevre', N'therese.lorphevre@hruc.ac.uk'),
    (19, '111-200', 200, 'HC_EEM', '111', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (19, '111-200', 200, 'HC_EEM', '111', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (20, '112-200', 200, 'HC_EEM', '112', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (20, '112-200', 200, 'HC_EEM', '112', 'HEAD_OF_SCHOOL', N'Therese Lorphevre', N'therese.lorphevre@hruc.ac.uk'),
    (20, '112-200', 200, 'HC_EEM', '112', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (20, '112-200', 200, 'HC_EEM', '112', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (21, '113-200', 200, 'HC_EEM', '113', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (21, '113-200', 200, 'HC_EEM', '113', 'HEAD_OF_SCHOOL', N'Therese Lorphevre', N'therese.lorphevre@hruc.ac.uk'),
    (21, '113-200', 200, 'HC_EEM', '113', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (21, '113-200', 200, 'HC_EEM', '113', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (22, '114-200', 200, 'HC_EEM', '114', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (22, '114-200', 200, 'HC_EEM', '114', 'HEAD_OF_SCHOOL', N'Therese Lorphevre', N'therese.lorphevre@hruc.ac.uk'),
    (22, '114-200', 200, 'HC_EEM', '114', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (22, '114-200', 200, 'HC_EEM', '114', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (23, '061-200', 200, 'HC_FLA', '061', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (23, '061-200', 200, 'HC_FLA', '061', 'HEAD_OF_SCHOOL', N'Nicola Gibson', N'Nicola.Gibson@hruc.ac.uk'),
    (23, '061-200', 200, 'HC_FLA', '061', 'ASSISTANT_PRINCIPAL', N'Nadia Khan', N'nadia.khan@hruc.ac.uk'),
    (23, '061-200', 200, 'HC_FLA', '061', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (24, '062-200', 200, 'HC_FLA', '062', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (24, '062-200', 200, 'HC_FLA', '062', 'HEAD_OF_SCHOOL', N'Nicola Gibson', N'Nicola.Gibson@hruc.ac.uk'),
    (24, '062-200', 200, 'HC_FLA', '062', 'ASSISTANT_PRINCIPAL', N'Nadia Khan', N'nadia.khan@hruc.ac.uk'),
    (24, '062-200', 200, 'HC_FLA', '062', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (25, '073-200', 200, 'HC_FLA', '073', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (25, '073-200', 200, 'HC_FLA', '073', 'HEAD_OF_SCHOOL', N'Nicola Gibson', N'Nicola.Gibson@hruc.ac.uk'),
    (25, '073-200', 200, 'HC_FLA', '073', 'ASSISTANT_PRINCIPAL', N'Nadia Khan', N'nadia.khan@hruc.ac.uk'),
    (25, '073-200', 200, 'HC_FLA', '073', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (26, '074-200', 200, 'HC_FLA', '074', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (26, '074-200', 200, 'HC_FLA', '074', 'HEAD_OF_SCHOOL', N'Nicola Gibson', N'Nicola.Gibson@hruc.ac.uk'),
    (26, '074-200', 200, 'HC_FLA', '074', 'ASSISTANT_PRINCIPAL', N'Nadia Khan', N'nadia.khan@hruc.ac.uk'),
    (26, '074-200', 200, 'HC_FLA', '074', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (27, '063-200', 200, 'HC_FLA', '063', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (27, '063-200', 200, 'HC_FLA', '063', 'HEAD_OF_SCHOOL', N'Nicola Gibson', N'Nicola.Gibson@hruc.ac.uk'),
    (27, '063-200', 200, 'HC_FLA', '063', 'ASSISTANT_PRINCIPAL', N'Nadia Khan', N'nadia.khan@hruc.ac.uk'),
    (27, '063-200', 200, 'HC_FLA', '063', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (28, '230-200', 200, 'HC_SIM', '230', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (28, '230-200', 200, 'HC_SIM', '230', 'HEAD_OF_SCHOOL', N'Chris Toms', N'chris.toms@hruc.ac.uk'),
    (28, '230-200', 200, 'HC_SIM', '230', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (28, '230-200', 200, 'HC_SIM', '230', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (29, '530-200', 200, 'HC_SIM', '530', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (29, '530-200', 200, 'HC_SIM', '530', 'HEAD_OF_SCHOOL', N'Chris Toms', N'chris.toms@hruc.ac.uk'),
    (29, '530-200', 200, 'HC_SIM', '530', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (29, '530-200', 200, 'HC_SIM', '530', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (30, '800-200', 200, 'HC_SIM', '800', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (30, '800-200', 200, 'HC_SIM', '800', 'HEAD_OF_SCHOOL', N'Chris Toms', N'chris.toms@hruc.ac.uk'),
    (30, '800-200', 200, 'HC_SIM', '800', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (30, '800-200', 200, 'HC_SIM', '800', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (31, '810-200', 200, 'HC_SIM', '810', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (31, '810-200', 200, 'HC_SIM', '810', 'HEAD_OF_SCHOOL', N'Chris Toms', N'chris.toms@hruc.ac.uk'),
    (31, '810-200', 200, 'HC_SIM', '810', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (31, '810-200', 200, 'HC_SIM', '810', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (32, '820-200', 200, 'HC_SIM', '820', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (32, '820-200', 200, 'HC_SIM', '820', 'HEAD_OF_SCHOOL', N'Chris Toms', N'chris.toms@hruc.ac.uk'),
    (32, '820-200', 200, 'HC_SIM', '820', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (32, '820-200', 200, 'HC_SIM', '820', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (33, '830-200', 200, 'HC_SIM', '830', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (33, '830-200', 200, 'HC_SIM', '830', 'HEAD_OF_SCHOOL', N'Chris Toms', N'chris.toms@hruc.ac.uk'),
    (33, '830-200', 200, 'HC_SIM', '830', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (33, '830-200', 200, 'HC_SIM', '830', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (34, '840-200', 200, 'HC_SIM', '840', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (34, '840-200', 200, 'HC_SIM', '840', 'HEAD_OF_SCHOOL', N'Chris Toms', N'chris.toms@hruc.ac.uk'),
    (34, '840-200', 200, 'HC_SIM', '840', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (34, '840-200', 200, 'HC_SIM', '840', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (35, '025-200', 200, 'HC_SIM', '025', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (35, '025-200', 200, 'HC_SIM', '025', 'HEAD_OF_SCHOOL', N'Chris Toms', N'chris.toms@hruc.ac.uk'),
    (35, '025-200', 200, 'HC_SIM', '025', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (35, '025-200', 200, 'HC_SIM', '025', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (36, '033-200', 200, 'HC_SIM', '033', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (36, '033-200', 200, 'HC_SIM', '033', 'HEAD_OF_SCHOOL', N'Chris Toms', N'chris.toms@hruc.ac.uk'),
    (36, '033-200', 200, 'HC_SIM', '033', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (36, '033-200', 200, 'HC_SIM', '033', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (37, '028-200', 200, 'HC_SIM', '028', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (37, '028-200', 200, 'HC_SIM', '028', 'HEAD_OF_SCHOOL', N'Chris Toms', N'chris.toms@hruc.ac.uk'),
    (37, '028-200', 200, 'HC_SIM', '028', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (37, '028-200', 200, 'HC_SIM', '028', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (38, '811-200', 200, 'HC_SIM', '811', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (38, '811-200', 200, 'HC_SIM', '811', 'HEAD_OF_SCHOOL', N'Chris Toms', N'chris.toms@hruc.ac.uk'),
    (38, '811-200', 200, 'HC_SIM', '811', 'ASSISTANT_PRINCIPAL', N'Sultan Soukani', N'sultan.soukani@hruc.ac.uk'),
    (38, '811-200', 200, 'HC_SIM', '811', 'PRINCIPAL', N'Jo Swindells', N'jo.swindells@hruc.ac.uk'),
    (39, '073-500', 500, 'RC_FLA', '073', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (39, '073-500', 500, 'RC_FLA', '073', 'HEAD_OF_SCHOOL', N'Paul Sim', N'Paul.Sim@hruc.ac.uk'),
    (39, '073-500', 500, 'RC_FLA', '073', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (39, '073-500', 500, 'RC_FLA', '073', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (40, '330-500', 500, 'RC_BSHCST', '330', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (40, '330-500', 500, 'RC_BSHCST', '330', 'HEAD_OF_SCHOOL', N'Hannah Talabany', NULL),
    (40, '330-500', 500, 'RC_BSHCST', '330', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (40, '330-500', 500, 'RC_BSHCST', '330', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (41, '610-500', 500, 'RC_BSHCST', '610', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (41, '610-500', 500, 'RC_BSHCST', '610', 'HEAD_OF_SCHOOL', N'Hannah Talabany', NULL),
    (41, '610-500', 500, 'RC_BSHCST', '610', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (41, '610-500', 500, 'RC_BSHCST', '610', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (42, '710-500', 500, 'RC_BSHCST', '710', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (42, '710-500', 500, 'RC_BSHCST', '710', 'HEAD_OF_SCHOOL', N'Hannah Talabany', NULL),
    (42, '710-500', 500, 'RC_BSHCST', '710', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (42, '710-500', 500, 'RC_BSHCST', '710', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (43, '770-500', 500, 'RC_BSHCST', '770', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (43, '770-500', 500, 'RC_BSHCST', '770', 'HEAD_OF_SCHOOL', N'Hannah Talabany', NULL),
    (43, '770-500', 500, 'RC_BSHCST', '770', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (43, '770-500', 500, 'RC_BSHCST', '770', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (44, '670-500', 500, 'HC_SIM', '670', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (44, '670-500', 500, 'HC_SIM', '670', 'HEAD_OF_SCHOOL', N'Hannah Talabany', NULL),
    (44, '670-500', 500, 'HC_SIM', '670', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (44, '670-500', 500, 'HC_SIM', '670', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (45, '630-500', 500, 'RC_BSHCST', '630', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (45, '630-500', 500, 'RC_BSHCST', '630', 'HEAD_OF_SCHOOL', N'Hannah Talabany', NULL),
    (45, '630-500', 500, 'RC_BSHCST', '630', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (45, '630-500', 500, 'RC_BSHCST', '630', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (46, '906-500', 500, 'RC_BSHCST', '906', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (46, '906-500', 500, 'RC_BSHCST', '906', 'HEAD_OF_SCHOOL', N'Hannah Talabany', NULL),
    (46, '906-500', 500, 'RC_BSHCST', '906', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (46, '906-500', 500, 'RC_BSHCST', '906', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (47, '903-500', 500, 'RC_BSHCST', '903', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (47, '903-500', 500, 'RC_BSHCST', '903', 'HEAD_OF_SCHOOL', N'Hannah Talabany', NULL),
    (47, '903-500', 500, 'RC_BSHCST', '903', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (47, '903-500', 500, 'RC_BSHCST', '903', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (48, '026-500', 500, 'RC_BSHCST', '026', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (48, '026-500', 500, 'RC_BSHCST', '026', 'HEAD_OF_SCHOOL', N'Hannah Talabany', NULL),
    (48, '026-500', 500, 'RC_BSHCST', '026', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (48, '026-500', 500, 'RC_BSHCST', '026', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (49, '530-500', 500, 'RC_COMPSCI', '530', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (49, '530-500', 500, 'RC_COMPSCI', '530', 'HEAD_OF_SCHOOL', N'Lee Roberts', N'lee.roberts@hruc.ac.uk'),
    (49, '530-500', 500, 'RC_COMPSCI', '530', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (49, '530-500', 500, 'RC_COMPSCI', '530', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (50, '905-500', 500, 'RC_COMPSCI', '905', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (50, '905-500', 500, 'RC_COMPSCI', '905', 'HEAD_OF_SCHOOL', N'Lee Roberts', N'lee.roberts@hruc.ac.uk'),
    (50, '905-500', 500, 'RC_COMPSCI', '905', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (50, '905-500', 500, 'RC_COMPSCI', '905', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (51, '811-500', 500, 'RC_COMPSCI', '811', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (51, '811-500', 500, 'RC_COMPSCI', '811', 'HEAD_OF_SCHOOL', N'Lee Roberts', N'lee.roberts@hruc.ac.uk'),
    (51, '811-500', 500, 'RC_COMPSCI', '811', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (51, '811-500', 500, 'RC_COMPSCI', '811', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (52, '410-500', 500, 'RC_CONENG', '410', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (52, '410-500', 500, 'RC_CONENG', '410', 'HEAD_OF_SCHOOL', N'Lee Roberts', N'lee.roberts@hruc.ac.uk'),
    (52, '410-500', 500, 'RC_CONENG', '410', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (52, '410-500', 500, 'RC_CONENG', '410', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (53, '460-500', 500, 'RC_CONENG', '460', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (53, '460-500', 500, 'RC_CONENG', '460', 'HEAD_OF_SCHOOL', N'Lee Roberts', N'lee.roberts@hruc.ac.uk'),
    (53, '460-500', 500, 'RC_CONENG', '460', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (53, '460-500', 500, 'RC_CONENG', '460', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (54, '430-500', 500, 'RC_CONENG', '430', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (54, '430-500', 500, 'RC_CONENG', '430', 'HEAD_OF_SCHOOL', N'Lee Roberts', N'lee.roberts@hruc.ac.uk'),
    (54, '430-500', 500, 'RC_CONENG', '430', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (54, '430-500', 500, 'RC_CONENG', '430', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (55, '030-500', 500, 'RC_CONENG', '030', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (55, '030-500', 500, 'RC_CONENG', '030', 'HEAD_OF_SCHOOL', N'Lee Roberts', N'lee.roberts@hruc.ac.uk'),
    (55, '030-500', 500, 'RC_CONENG', '030', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (55, '030-500', 500, 'RC_CONENG', '030', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (56, '100-500', 500, 'RC_ESEM', '100', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (56, '100-500', 500, 'RC_ESEM', '100', 'HEAD_OF_SCHOOL', N'Caroline Ludbrook', N'caroline.ludbrook@hruc.ac.uk'),
    (56, '100-500', 500, 'RC_ESEM', '100', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (56, '100-500', 500, 'RC_ESEM', '100', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (57, '114-500', 500, 'RC_ESEM', '114', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (57, '114-500', 500, 'RC_ESEM', '114', 'HEAD_OF_SCHOOL', N'Caroline Ludbrook', N'caroline.ludbrook@hruc.ac.uk'),
    (57, '114-500', 500, 'RC_ESEM', '114', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (57, '114-500', 500, 'RC_ESEM', '114', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (58, '112-500', 500, 'RC_SFC', '112', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (58, '112-500', 500, 'RC_SFC', '112', 'HEAD_OF_SCHOOL', N'Caroline Ludbrook', N'caroline.ludbrook@hruc.ac.uk'),
    (58, '112-500', 500, 'RC_SFC', '112', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (58, '112-500', 500, 'RC_SFC', '112', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (59, '111-500', 500, 'RC_ESEM', '111', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (59, '111-500', 500, 'RC_ESEM', '111', 'HEAD_OF_SCHOOL', N'Caroline Ludbrook', N'caroline.ludbrook@hruc.ac.uk'),
    (59, '111-500', 500, 'RC_ESEM', '111', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (59, '111-500', 500, 'RC_ESEM', '111', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (60, '113-500', 500, 'RC_ESEM', '113', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (60, '113-500', 500, 'RC_ESEM', '113', 'HEAD_OF_SCHOOL', N'Caroline Ludbrook', N'caroline.ludbrook@hruc.ac.uk'),
    (60, '113-500', 500, 'RC_ESEM', '113', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (60, '113-500', 500, 'RC_ESEM', '113', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (61, '062-500', 500, 'RC_HEYSL', '062', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (61, '062-500', 500, 'RC_HEYSL', '062', 'HEAD_OF_SCHOOL', N'Toni Whitehouse', N'toni.whitehouse@hruc.ac.uk'),
    (61, '062-500', 500, 'RC_HEYSL', '062', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (61, '062-500', 500, 'RC_HEYSL', '062', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (62, '750-500', 500, 'RC_HEYSL', '750', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (62, '750-500', 500, 'RC_HEYSL', '750', 'HEAD_OF_SCHOOL', N'Toni Whitehouse', N'toni.whitehouse@hruc.ac.uk'),
    (62, '750-500', 500, 'RC_HEYSL', '750', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (62, '750-500', 500, 'RC_HEYSL', '750', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (63, '064-500', 500, 'RC_HEYSL', '064', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (63, '064-500', 500, 'RC_HEYSL', '064', 'HEAD_OF_SCHOOL', N'Toni Whitehouse', N'toni.whitehouse@hruc.ac.uk'),
    (63, '064-500', 500, 'RC_HEYSL', '064', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (63, '064-500', 500, 'RC_HEYSL', '064', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (64, '061-500', 500, 'RC_HEYSL', '061', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (64, '061-500', 500, 'RC_HEYSL', '061', 'HEAD_OF_SCHOOL', N'Toni Whitehouse', N'toni.whitehouse@hruc.ac.uk'),
    (64, '061-500', 500, 'RC_HEYSL', '061', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (64, '061-500', 500, 'RC_HEYSL', '061', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (65, '210-500', 500, 'RC_PAMED', '210', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (65, '210-500', 500, 'RC_PAMED', '210', 'HEAD_OF_SCHOOL', N'Jo Terrell', N'Jo.Terrell@hruc.ac.uk'),
    (65, '210-500', 500, 'RC_PAMED', '210', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (65, '210-500', 500, 'RC_PAMED', '210', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (66, '230-500', 500, 'RC_PAMED', '230', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (66, '230-500', 500, 'RC_PAMED', '230', 'HEAD_OF_SCHOOL', N'Jo Terrell', N'Jo.Terrell@hruc.ac.uk'),
    (66, '230-500', 500, 'RC_PAMED', '230', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (66, '230-500', 500, 'RC_PAMED', '230', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (67, '240-500', 500, 'RC_PAMED', '240', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (67, '240-500', 500, 'RC_PAMED', '240', 'HEAD_OF_SCHOOL', N'Jo Terrell', N'Jo.Terrell@hruc.ac.uk'),
    (67, '240-500', 500, 'RC_PAMED', '240', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (67, '240-500', 500, 'RC_PAMED', '240', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (68, '250-500', 500, 'RC_PAMED', '250', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (68, '250-500', 500, 'RC_PAMED', '250', 'HEAD_OF_SCHOOL', N'Jo Terrell', N'Jo.Terrell@hruc.ac.uk'),
    (68, '250-500', 500, 'RC_PAMED', '250', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (68, '250-500', 500, 'RC_PAMED', '250', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (69, '830-500', 500, 'RC_SFC', '830', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (69, '830-500', 500, 'RC_SFC', '830', 'HEAD_OF_SCHOOL', N'Caroline Ludbrook', N'caroline.ludbrook@hruc.ac.uk'),
    (69, '830-500', 500, 'RC_SFC', '830', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (69, '830-500', 500, 'RC_SFC', '830', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (70, '810-500', 500, 'RC_SFC', '810', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (70, '810-500', 500, 'RC_SFC', '810', 'HEAD_OF_SCHOOL', N'Caroline Ludbrook', N'caroline.ludbrook@hruc.ac.uk'),
    (70, '810-500', 500, 'RC_SFC', '810', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (70, '810-500', 500, 'RC_SFC', '810', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (71, '800-500', 500, 'RC_COMPSCI', '800', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (71, '800-500', 500, 'RC_COMPSCI', '800', 'HEAD_OF_SCHOOL', N'Caroline Ludbrook', N'caroline.ludbrook@hruc.ac.uk'),
    (71, '800-500', 500, 'RC_COMPSCI', '800', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (71, '800-500', 500, 'RC_COMPSCI', '800', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (72, '820-500', 500, 'RC_ESEM', '820', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (72, '820-500', 500, 'RC_ESEM', '820', 'HEAD_OF_SCHOOL', N'Caroline Ludbrook', N'caroline.ludbrook@hruc.ac.uk'),
    (72, '820-500', 500, 'RC_ESEM', '820', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (72, '820-500', 500, 'RC_ESEM', '820', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (73, '840-500', 500, 'RC_SFC', '840', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (73, '840-500', 500, 'RC_SFC', '840', 'HEAD_OF_SCHOOL', N'Caroline Ludbrook', N'caroline.ludbrook@hruc.ac.uk'),
    (73, '840-500', 500, 'RC_SFC', '840', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (73, '840-500', 500, 'RC_SFC', '840', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (74, '850-500', 500, 'RC_BSHCST', '850', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (74, '850-500', 500, 'RC_BSHCST', '850', 'HEAD_OF_SCHOOL', N'Caroline Ludbrook', N'caroline.ludbrook@hruc.ac.uk'),
    (74, '850-500', 500, 'RC_BSHCST', '850', 'ASSISTANT_PRINCIPAL', N'Kai Barnes', N'kai.barnes@hruc.ac.uk'),
    (74, '850-500', 500, 'RC_BSHCST', '850', 'PRINCIPAL', N'Gavin Hughes', N'gavin.hughes@hruc.ac.uk'),
    (75, '026-100', 100, 'UC_BS', '026', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (75, '026-100', 100, 'UC_BS', '026', 'HEAD_OF_SCHOOL', N'Arfan Sadiq', N'arfan.sadiq@hruc.ac.uk'),
    (75, '026-100', 100, 'UC_BS', '026', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (75, '026-100', 100, 'UC_BS', '026', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (76, '610-100', 100, 'UC_BS', '610', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (76, '610-100', 100, 'UC_BS', '610', 'HEAD_OF_SCHOOL', N'Arfan Sadiq', N'arfan.sadiq@hruc.ac.uk'),
    (76, '610-100', 100, 'UC_BS', '610', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (76, '610-100', 100, 'UC_BS', '610', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (77, '630-100', 100, 'UC_BS', '630', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (77, '630-100', 100, 'UC_BS', '630', 'HEAD_OF_SCHOOL', N'Arfan Sadiq', N'arfan.sadiq@hruc.ac.uk'),
    (77, '630-100', 100, 'UC_BS', '630', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (77, '630-100', 100, 'UC_BS', '630', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (78, '670-100', 100, 'UC_BS', '670', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (78, '670-100', 100, 'UC_BS', '670', 'HEAD_OF_SCHOOL', N'Arfan Sadiq', N'arfan.sadiq@hruc.ac.uk'),
    (78, '670-100', 100, 'UC_BS', '670', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (78, '670-100', 100, 'UC_BS', '670', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (79, '906-100', 100, 'UC_BS', '906', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (79, '906-100', 100, 'UC_BS', '906', 'HEAD_OF_SCHOOL', N'Arfan Sadiq', N'arfan.sadiq@hruc.ac.uk'),
    (79, '906-100', 100, 'UC_BS', '906', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (79, '906-100', 100, 'UC_BS', '906', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (80, '600-100', 100, 'UC_BS', '600', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (80, '600-100', 100, 'UC_BS', '600', 'HEAD_OF_SCHOOL', N'Arfan Sadiq', N'arfan.sadiq@hruc.ac.uk'),
    (80, '600-100', 100, 'UC_BS', '600', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (80, '600-100', 100, 'UC_BS', '600', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (81, '510-100', 100, 'UC_COMP', '510', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (81, '510-100', 100, 'UC_COMP', '510', 'HEAD_OF_SCHOOL', N'Patrick Vernon', N'patrick.vernon@hruc.ac.uk'),
    (81, '510-100', 100, 'UC_COMP', '510', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (81, '510-100', 100, 'UC_COMP', '510', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (82, '510-110', 110, 'UC_COMP', '510', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (82, '510-110', 110, 'UC_COMP', '510', 'HEAD_OF_SCHOOL', N'Patrick Vernon', N'patrick.vernon@hruc.ac.uk'),
    (82, '510-110', 110, 'UC_COMP', '510', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (82, '510-110', 110, 'UC_COMP', '510', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (83, '530-100', 100, 'UC_COMP', '530', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (83, '530-100', 100, 'UC_COMP', '530', 'HEAD_OF_SCHOOL', N'Patrick Vernon', N'patrick.vernon@hruc.ac.uk'),
    (83, '530-100', 100, 'UC_COMP', '530', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (83, '530-100', 100, 'UC_COMP', '530', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (84, '530-110', 110, 'UC_COMP', '530', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (84, '530-110', 110, 'UC_COMP', '530', 'HEAD_OF_SCHOOL', N'Patrick Vernon', N'patrick.vernon@hruc.ac.uk'),
    (84, '530-110', 110, 'UC_COMP', '530', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (84, '530-110', 110, 'UC_COMP', '530', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (85, '025-100', 100, 'UC_COMP', '025', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (85, '025-100', 100, 'UC_COMP', '025', 'HEAD_OF_SCHOOL', N'Patrick Vernon', N'patrick.vernon@hruc.ac.uk'),
    (85, '025-100', 100, 'UC_COMP', '025', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (85, '025-100', 100, 'UC_COMP', '025', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (86, '905-110', 110, 'UC_COMP', '905', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (86, '905-110', 110, 'UC_COMP', '905', 'HEAD_OF_SCHOOL', N'Patrick Vernon', N'patrick.vernon@hruc.ac.uk'),
    (86, '905-110', 110, 'UC_COMP', '905', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (86, '905-110', 110, 'UC_COMP', '905', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (87, '905-100', 100, 'UC_COMP', '905', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (87, '905-100', 100, 'UC_COMP', '905', 'HEAD_OF_SCHOOL', N'Patrick Vernon', N'patrick.vernon@hruc.ac.uk'),
    (87, '905-100', 100, 'UC_COMP', '905', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (87, '905-100', 100, 'UC_COMP', '905', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (88, '100-100', 100, 'UC_ELTFLS', '100', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (88, '100-100', 100, 'UC_ELTFLS', '100', 'HEAD_OF_SCHOOL', N'Sharon MacNamee', N'sharon.macnamee@hruc.ac.uk'),
    (88, '100-100', 100, 'UC_ELTFLS', '100', 'ASSISTANT_PRINCIPAL', N'Robyn Green', N'robyn.green@hruc.ac.uk'),
    (88, '100-100', 100, 'UC_ELTFLS', '100', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (89, '410-100', 100, 'UC_ENGME', '410', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (89, '410-100', 100, 'UC_ENGME', '410', 'HEAD_OF_SCHOOL', N'Maruf Tungekar', N'maruf.tungekar@hruc.ac.uk'),
    (89, '410-100', 100, 'UC_ENGME', '410', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (89, '410-100', 100, 'UC_ENGME', '410', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (90, '410-110', 110, 'UC_ENGME', '410', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (90, '410-110', 110, 'UC_ENGME', '410', 'HEAD_OF_SCHOOL', N'Maruf Tungekar', N'maruf.tungekar@hruc.ac.uk'),
    (90, '410-110', 110, 'UC_ENGME', '410', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (90, '410-110', 110, 'UC_ENGME', '410', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (91, '430-100', 100, 'UC_ENGME', '430', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (91, '430-100', 100, 'UC_ENGME', '430', 'HEAD_OF_SCHOOL', N'Maruf Tungekar', N'maruf.tungekar@hruc.ac.uk'),
    (91, '430-100', 100, 'UC_ENGME', '430', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (91, '430-100', 100, 'UC_ENGME', '430', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (92, '430-110', 110, 'UC_ENGME', '430', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (92, '430-110', 110, 'UC_ENGME', '430', 'HEAD_OF_SCHOOL', N'Maruf Tungekar', N'maruf.tungekar@hruc.ac.uk'),
    (92, '430-110', 110, 'UC_ENGME', '430', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (92, '430-110', 110, 'UC_ENGME', '430', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (93, '030-100', 100, 'UC_ENGME', '030', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (93, '030-100', 100, 'UC_ENGME', '030', 'HEAD_OF_SCHOOL', N'Maruf Tungekar', N'maruf.tungekar@hruc.ac.uk'),
    (93, '030-100', 100, 'UC_ENGME', '030', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (93, '030-100', 100, 'UC_ENGME', '030', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (94, '030-110', 110, 'UC_ENGME', '030', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (94, '030-110', 110, 'UC_ENGME', '030', 'HEAD_OF_SCHOOL', N'Maruf Tungekar', N'maruf.tungekar@hruc.ac.uk'),
    (94, '030-110', 110, 'UC_ENGME', '030', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (94, '030-110', 110, 'UC_ENGME', '030', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (95, '440-100', 100, 'UC_ENGTI', '440', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (95, '440-100', 100, 'UC_ENGTI', '440', 'HEAD_OF_SCHOOL', N'Andrew Reeks', N'Andrew.Reeks@hruc.ac.uk'),
    (95, '440-100', 100, 'UC_ENGTI', '440', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (95, '440-100', 100, 'UC_ENGTI', '440', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (96, '460-100', 100, 'UC_ENGTI', '460', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (96, '460-100', 100, 'UC_ENGTI', '460', 'HEAD_OF_SCHOOL', N'Andrew Reeks', N'Andrew.Reeks@hruc.ac.uk'),
    (96, '460-100', 100, 'UC_ENGTI', '460', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (96, '460-100', 100, 'UC_ENGTI', '460', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (97, '460-110', 110, 'UC_ENGTI', '460', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (97, '460-110', 110, 'UC_ENGTI', '460', 'HEAD_OF_SCHOOL', N'Andrew Reeks', N'Andrew.Reeks@hruc.ac.uk'),
    (97, '460-110', 110, 'UC_ENGTI', '460', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (97, '460-110', 110, 'UC_ENGTI', '460', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (98, '024-100', 100, 'UC_ENGTI', '024', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (98, '024-100', 100, 'UC_ENGTI', '024', 'HEAD_OF_SCHOOL', N'Andrew Reeks', N'Andrew.Reeks@hruc.ac.uk'),
    (98, '024-100', 100, 'UC_ENGTI', '024', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (98, '024-100', 100, 'UC_ENGTI', '024', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (99, '024-110', 110, 'UC_ENGTI', '024', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (99, '024-110', 110, 'UC_ENGTI', '024', 'HEAD_OF_SCHOOL', N'Andrew Reeks', N'Andrew.Reeks@hruc.ac.uk'),
    (99, '024-110', 110, 'UC_ENGTI', '024', 'ASSISTANT_PRINCIPAL', N'Asif Khan', N'asif.khan@hruc.ac.uk'),
    (99, '024-110', 110, 'UC_ENGTI', '024', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (100, '111-100', 100, 'UC_ENMA', '111', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (100, '111-100', 100, 'UC_ENMA', '111', 'HEAD_OF_SCHOOL', N'Bianca Fanciullacci', N'Bianca.Fanciullacci@hruc.ac.uk'),
    (100, '111-100', 100, 'UC_ENMA', '111', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (100, '111-100', 100, 'UC_ENMA', '111', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (101, '112-100', 100, 'UC_ENMA', '112', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (101, '112-100', 100, 'UC_ENMA', '112', 'HEAD_OF_SCHOOL', N'Bianca Fanciullacci', N'Bianca.Fanciullacci@hruc.ac.uk'),
    (101, '112-100', 100, 'UC_ENMA', '112', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (101, '112-100', 100, 'UC_ENMA', '112', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (102, '113-100', 100, 'UC_ENMA', '113', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (102, '113-100', 100, 'UC_ENMA', '113', 'HEAD_OF_SCHOOL', N'Bianca Fanciullacci', N'Bianca.Fanciullacci@hruc.ac.uk'),
    (102, '113-100', 100, 'UC_ENMA', '113', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (102, '113-100', 100, 'UC_ENMA', '113', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (103, '114-100', 100, 'UC_ENMA', '114', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (103, '114-100', 100, 'UC_ENMA', '114', 'HEAD_OF_SCHOOL', N'Bianca Fanciullacci', N'Bianca.Fanciullacci@hruc.ac.uk'),
    (103, '114-100', 100, 'UC_ENMA', '114', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (103, '114-100', 100, 'UC_ENMA', '114', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (104, '061-100', 100, 'UC_ELTFLS', '061', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (104, '061-100', 100, 'UC_ELTFLS', '061', 'ASSISTANT_PRINCIPAL', N'Nadia Khan', N'nadia.khan@hruc.ac.uk'),
    (104, '061-100', 100, 'UC_ELTFLS', '061', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (105, '062-100', 100, 'UC_ELTFLS', '062', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (105, '062-100', 100, 'UC_ELTFLS', '062', 'ASSISTANT_PRINCIPAL', N'Nadia Khan', N'nadia.khan@hruc.ac.uk'),
    (105, '062-100', 100, 'UC_ELTFLS', '062', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (106, '073-100', 100, 'UC_ELTFLS', '073', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (106, '073-100', 100, 'UC_ELTFLS', '073', 'HEAD_OF_SCHOOL', N'Jane Harris', N'Jane.Harris@hruc.ac.uk'),
    (106, '073-100', 100, 'UC_ELTFLS', '073', 'ASSISTANT_PRINCIPAL', N'Nadia Khan', N'nadia.khan@hruc.ac.uk'),
    (106, '073-100', 100, 'UC_ELTFLS', '073', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (107, '074-100', 100, 'UC_ELTFLS', '074', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (107, '074-100', 100, 'UC_ELTFLS', '074', 'HEAD_OF_SCHOOL', N'Jane Harris', N'Jane.Harris@hruc.ac.uk'),
    (107, '074-100', 100, 'UC_ELTFLS', '074', 'ASSISTANT_PRINCIPAL', N'Nadia Khan', N'nadia.khan@hruc.ac.uk'),
    (107, '074-100', 100, 'UC_ELTFLS', '074', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (108, '064-100', 100, 'UC_HBHEP', '064', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (108, '064-100', 100, 'UC_HBHEP', '064', 'HEAD_OF_SCHOOL', N'Cheryl Robinson', N'Cheryl.Robinson@hruc.ac.uk'),
    (108, '064-100', 100, 'UC_HBHEP', '064', 'ASSISTANT_PRINCIPAL', N'Robyn Green', N'robyn.green@hruc.ac.uk'),
    (108, '064-100', 100, 'UC_HBHEP', '064', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (109, '240-100', 100, 'UC_HBHEP', '240', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (109, '240-100', 100, 'UC_HBHEP', '240', 'HEAD_OF_SCHOOL', N'Cheryl Robinson', N'Cheryl.Robinson@hruc.ac.uk'),
    (109, '240-100', 100, 'UC_HBHEP', '240', 'ASSISTANT_PRINCIPAL', N'Robyn Green', N'robyn.green@hruc.ac.uk'),
    (109, '240-100', 100, 'UC_HBHEP', '240', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (110, '250-100', 100, 'UC_HBHEP', '250', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (110, '250-100', 100, 'UC_HBHEP', '250', 'HEAD_OF_SCHOOL', N'Cheryl Robinson', N'Cheryl.Robinson@hruc.ac.uk'),
    (110, '250-100', 100, 'UC_HBHEP', '250', 'ASSISTANT_PRINCIPAL', N'Robyn Green', N'robyn.green@hruc.ac.uk'),
    (110, '250-100', 100, 'UC_HBHEP', '250', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (111, '310-100', 100, 'UC_HBHEP', '310', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (111, '310-100', 100, 'UC_HBHEP', '310', 'HEAD_OF_SCHOOL', N'Cheryl Robinson', N'Cheryl.Robinson@hruc.ac.uk'),
    (111, '310-100', 100, 'UC_HBHEP', '310', 'ASSISTANT_PRINCIPAL', N'Robyn Green', N'robyn.green@hruc.ac.uk'),
    (111, '310-100', 100, 'UC_HBHEP', '310', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (112, '320-100', 100, 'UC_HBHEP', '320', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (112, '320-100', 100, 'UC_HBHEP', '320', 'HEAD_OF_SCHOOL', N'Cheryl Robinson', N'Cheryl.Robinson@hruc.ac.uk'),
    (112, '320-100', 100, 'UC_HBHEP', '320', 'ASSISTANT_PRINCIPAL', N'Robyn Green', N'robyn.green@hruc.ac.uk'),
    (112, '320-100', 100, 'UC_HBHEP', '320', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (113, '330-100', 100, 'UC_HBHEP', '330', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (113, '330-100', 100, 'UC_HBHEP', '330', 'HEAD_OF_SCHOOL', N'Cheryl Robinson', N'Cheryl.Robinson@hruc.ac.uk'),
    (113, '330-100', 100, 'UC_HBHEP', '330', 'ASSISTANT_PRINCIPAL', N'Robyn Green', N'robyn.green@hruc.ac.uk'),
    (113, '330-100', 100, 'UC_HBHEP', '330', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (114, '903-100', 100, 'UC_HBHEP', '903', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (114, '903-100', 100, 'UC_HBHEP', '903', 'HEAD_OF_SCHOOL', N'Cheryl Robinson', N'Cheryl.Robinson@hruc.ac.uk'),
    (114, '903-100', 100, 'UC_HBHEP', '903', 'ASSISTANT_PRINCIPAL', N'Robyn Green', N'robyn.green@hruc.ac.uk'),
    (114, '903-100', 100, 'UC_HBHEP', '903', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (115, '023-100', 100, 'UC_HBHEP', '023', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (115, '023-100', 100, 'UC_HBHEP', '023', 'HEAD_OF_SCHOOL', N'Cheryl Robinson', N'Cheryl.Robinson@hruc.ac.uk'),
    (115, '023-100', 100, 'UC_HBHEP', '023', 'ASSISTANT_PRINCIPAL', N'Robyn Green', N'robyn.green@hruc.ac.uk'),
    (115, '023-100', 100, 'UC_HBHEP', '023', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (116, '210-100', 100, 'UC_HSCCA', '210', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (116, '210-100', 100, 'UC_HSCCA', '210', 'HEAD_OF_SCHOOL', N'Rose Etim-Ibom', N'rose.etimibom@hruc.ac.uk'),
    (116, '210-100', 100, 'UC_HSCCA', '210', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (116, '210-100', 100, 'UC_HSCCA', '210', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (117, '230-100', 100, 'UC_HSCCA', '230', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (117, '230-100', 100, 'UC_HSCCA', '230', 'HEAD_OF_SCHOOL', N'Rose Etim-Ibom', N'rose.etimibom@hruc.ac.uk'),
    (117, '230-100', 100, 'UC_HSCCA', '230', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (117, '230-100', 100, 'UC_HSCCA', '230', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (118, '750-100', 100, 'UC_HSCCA', '750', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (118, '750-100', 100, 'UC_HSCCA', '750', 'HEAD_OF_SCHOOL', N'Rose Etim-Ibom', N'rose.etimibom@hruc.ac.uk'),
    (118, '750-100', 100, 'UC_HSCCA', '750', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (118, '750-100', 100, 'UC_HSCCA', '750', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (119, '909-100', 100, 'UC_HSCCA', '909', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (119, '909-100', 100, 'UC_HSCCA', '909', 'HEAD_OF_SCHOOL', N'Rose Etim-Ibom', N'rose.etimibom@hruc.ac.uk'),
    (119, '909-100', 100, 'UC_HSCCA', '909', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (119, '909-100', 100, 'UC_HSCCA', '909', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (120, '029-100', 100, 'UC_HSCCA', '029', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (120, '029-100', 100, 'UC_HSCCA', '029', 'HEAD_OF_SCHOOL', N'Rose Etim-Ibom', N'rose.etimibom@hruc.ac.uk'),
    (120, '029-100', 100, 'UC_HSCCA', '029', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (120, '029-100', 100, 'UC_HSCCA', '029', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (121, '710-100', 100, 'UC_STPS', '710', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (121, '710-100', 100, 'UC_STPS', '710', 'HEAD_OF_SCHOOL', N'Jessica Clapson', N'Jessica.Clapson@hruc.ac.uk'),
    (121, '710-100', 100, 'UC_STPS', '710', 'ASSISTANT_PRINCIPAL', N'Robyn Green', N'robyn.green@hruc.ac.uk'),
    (121, '710-100', 100, 'UC_STPS', '710', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (122, '720-100', 100, 'UC_STPS', '720', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (122, '720-100', 100, 'UC_STPS', '720', 'HEAD_OF_SCHOOL', N'Jessica Clapson', N'Jessica.Clapson@hruc.ac.uk'),
    (122, '720-100', 100, 'UC_STPS', '720', 'ASSISTANT_PRINCIPAL', N'Robyn Green', N'robyn.green@hruc.ac.uk'),
    (122, '720-100', 100, 'UC_STPS', '720', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (123, '770-100', 100, 'UC_STPS', '770', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (123, '770-100', 100, 'UC_STPS', '770', 'HEAD_OF_SCHOOL', N'Jessica Clapson', N'Jessica.Clapson@hruc.ac.uk'),
    (123, '770-100', 100, 'UC_STPS', '770', 'ASSISTANT_PRINCIPAL', N'Robyn Green', N'robyn.green@hruc.ac.uk'),
    (123, '770-100', 100, 'UC_STPS', '770', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (124, '027-100', 100, 'UC_STPS', '027', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (124, '027-100', 100, 'UC_STPS', '027', 'HEAD_OF_SCHOOL', N'Jessica Clapson', N'Jessica.Clapson@hruc.ac.uk'),
    (124, '027-100', 100, 'UC_STPS', '027', 'ASSISTANT_PRINCIPAL', N'Robyn Green', N'robyn.green@hruc.ac.uk'),
    (124, '027-100', 100, 'UC_STPS', '027', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (125, '620-100', 100, 'UC_TT', '620', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (125, '620-100', 100, 'UC_TT', '620', 'ASSISTANT_PRINCIPAL', N'Louise Southam', N'louise.southam@hruc.ac.uk'),
    (125, '620-100', 100, 'UC_TT', '620', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (126, '800-100', 100, 'UC_UCA', '800', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (126, '800-100', 100, 'UC_UCA', '800', 'HEAD_OF_SCHOOL', N'Jack Harris', N'Jack.Harris@hruc.ac.uk'),
    (126, '800-100', 100, 'UC_UCA', '800', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (126, '800-100', 100, 'UC_UCA', '800', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (127, '810-100', 100, 'UC_UCA', '810', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (127, '810-100', 100, 'UC_UCA', '810', 'HEAD_OF_SCHOOL', N'Jack Harris', N'Jack.Harris@hruc.ac.uk'),
    (127, '810-100', 100, 'UC_UCA', '810', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (127, '810-100', 100, 'UC_UCA', '810', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (128, '850-100', 100, 'UC_UCA', '850', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (128, '850-100', 100, 'UC_UCA', '850', 'HEAD_OF_SCHOOL', N'Jack Harris', N'Jack.Harris@hruc.ac.uk'),
    (128, '850-100', 100, 'UC_UCA', '850', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (128, '850-100', 100, 'UC_UCA', '850', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (129, '820-100', 100, 'UC_UCA', '820', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (129, '820-100', 100, 'UC_UCA', '820', 'HEAD_OF_SCHOOL', N'Jack Harris', N'Jack.Harris@hruc.ac.uk'),
    (129, '820-100', 100, 'UC_UCA', '820', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (129, '820-100', 100, 'UC_UCA', '820', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (130, '830-100', 100, 'UC_UCA', '830', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (130, '830-100', 100, 'UC_UCA', '830', 'HEAD_OF_SCHOOL', N'Jack Harris', N'Jack.Harris@hruc.ac.uk'),
    (130, '830-100', 100, 'UC_UCA', '830', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (130, '830-100', 100, 'UC_UCA', '830', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (131, '840-100', 100, 'UC_UCA', '840', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (131, '840-100', 100, 'UC_UCA', '840', 'HEAD_OF_SCHOOL', N'Jack Harris', N'Jack.Harris@hruc.ac.uk'),
    (131, '840-100', 100, 'UC_UCA', '840', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (131, '840-100', 100, 'UC_UCA', '840', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (132, '811-100', 100, 'UC_UCA', '811', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (132, '811-100', 100, 'UC_UCA', '811', 'HEAD_OF_SCHOOL', N'Jack Harris', N'Jack.Harris@hruc.ac.uk'),
    (132, '811-100', 100, 'UC_UCA', '811', 'ASSISTANT_PRINCIPAL', N'Alastair Mullins', N'alastair.mullins@hruc.ac.uk'),
    (132, '811-100', 100, 'UC_UCA', '811', 'PRINCIPAL', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (133, '076-100', 100, 'CS_DIRSS', '076', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (133, '076-100', 100, 'CS_DIRSS', '076', 'MANAGER', N'Sharon Croxon', N'sharon.croxon@hruc.ac.uk'),
    (133, '076-100', 100, 'CS_DIRSS', '076', 'ASSISTANT_DIRECTOR', N'Lee Janaway', N'lee.janaway@hruc.ac.uk'),
    (133, '076-100', 100, 'CS_DIRSS', '076', 'DIRECTOR', N'Kiran Rami', N'kiran.rami@hruc.ac.uk'),
    (134, '076-500', 500, 'CS_DIRSS', '076', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (134, '076-500', 500, 'CS_DIRSS', '076', 'MANAGER', N'Cait Orton', N'Cait.Orton@hruc.ac.uk'),
    (134, '076-500', 500, 'CS_DIRSS', '076', 'ASSISTANT_DIRECTOR', N'Lee Janaway', N'lee.janaway@hruc.ac.uk'),
    (134, '076-500', 500, 'CS_DIRSS', '076', 'DIRECTOR', N'Kiran Rami', N'kiran.rami@hruc.ac.uk'),
    (135, '076-200', 200, 'CS_DIRSS', '076', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (135, '076-200', 200, 'CS_DIRSS', '076', 'MANAGER', N'Sharon McCann', N'sharon.mccann@hruc.ac.uk'),
    (135, '076-200', 200, 'CS_DIRSS', '076', 'ASSISTANT_DIRECTOR', N'Lee Janaway', N'lee.janaway@hruc.ac.uk'),
    (135, '076-200', 200, 'CS_DIRSS', '076', 'DIRECTOR', N'Kiran Rami', N'kiran.rami@hruc.ac.uk'),
    (136, '071-100', 100, 'CS_EST', '071', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (136, '071-100', 100, 'CS_EST', '071', 'MANAGER', N'Simon Grubb', N'Simon.Grubb@hruc.ac.uk'),
    (136, '071-100', 100, 'CS_EST', '071', 'ASSISTANT_DIRECTOR', N'Tim Hulme', N'Timothy.Hulme@hruc.ac.uk'),
    (136, '071-100', 100, 'CS_EST', '071', 'DIRECTOR', N'TBC', NULL),
    (137, '071-500', 500, 'CS_EST', '071', 'FINANCE_BP', N'Susan Farrow', N'Susan.Farrow@hruc.ac.uk'),
    (137, '071-500', 500, 'CS_EST', '071', 'MANAGER', N'TBC', NULL),
    (137, '071-500', 500, 'CS_EST', '071', 'ASSISTANT_DIRECTOR', N'Tim Hulme', N'Timothy.Hulme@hruc.ac.uk'),
    (137, '071-500', 500, 'CS_EST', '071', 'DIRECTOR', N'TBC', NULL),
    (138, '071-200', 200, 'CS_EST', '071', 'FINANCE_BP', N'Gyulgyun Hasan', N'Gyulgyun.Hasan@hruc.ac.uk'),
    (138, '071-200', 200, 'CS_EST', '071', 'MANAGER', N'Elisabeth O’Malley', N'elisabeth.omalley@hruc.ac.uk'),
    (138, '071-200', 200, 'CS_EST', '071', 'ASSISTANT_DIRECTOR', N'Tim Hulme', N'Timothy.Hulme@hruc.ac.uk'),
    (138, '071-200', 200, 'CS_EST', '071', 'DIRECTOR', N'TBC', NULL),
    (139, '904-100', 100, 'GR_APS', '904', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (139, '904-100', 100, 'GR_APS', '904', 'MANAGER', N'Tasmen Styles', N'Tasmen.Styles@hruc.ac.uk'),
    (139, '904-100', 100, 'GR_APS', '904', 'DIRECTOR', N'Jan Newboald', N'jan.newbould@hruc.ac.uk'),
    (140, '020-100', 100, 'GR_APS', '020', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (140, '020-100', 100, 'GR_APS', '020', 'MANAGER', N'Harpal Lehal', N'harpal.lehal@hruc.ac.uk'),
    (140, '020-100', 100, 'GR_APS', '020', 'DIRECTOR', N'Jan Newboald', N'jan.newbould@hruc.ac.uk'),
    (141, '019-100', 100, 'GR_APS', '019', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (141, '019-100', 100, 'GR_APS', '019', 'MANAGER', N'Giles Strachan', N'giles.strachan@hruc.ac.uk'),
    (141, '019-100', 100, 'GR_APS', '019', 'DIRECTOR', N'Jan Newboald', N'jan.newbould@hruc.ac.uk'),
    (142, '078-100', 100, 'CS_MARK', '078', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (142, '078-100', 100, 'CS_MARK', '078', 'MANAGER', N'Peter Eley', N'peter.eley@hruc.ac.uk'),
    (142, '078-100', 100, 'CS_MARK', '078', 'MANAGER', N'Lucy McCann', N'lucy.mccann@hruc.ac.uk'),
    (142, '078-100', 100, 'CS_MARK', '078', 'DIRECTOR', N'Mark Burey', N'mark.burey@hruc.ac.uk'),
    (143, '088-100', 100, 'UC_TT', '088', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (143, '088-100', 100, 'UC_TT', '088', 'DIRECTOR', N'Sarah Steadman', N'sarah.steadman@hruc.ac.uk'),
    (144, '080-100', 100, 'CS_FIN', '080', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (144, '080-100', 100, 'CS_FIN', '080', 'MANAGER', N'Surbjit Sidhu', N'Surbjit.Sidhu@hruc.ac.uk'),
    (144, '080-100', 100, 'CS_FIN', '080', 'MANAGER', N'Ekaterina Kosova', N'Ekaterina.Kosova@hruc.ac.uk'),
    (144, '080-100', 100, 'CS_FIN', '080', 'DIRECTOR', N'Yomi Okunola (CFO)', N'yomi.okunola@hruc.ac.uk'),
    (145, '084-100', 100, 'CS_FIN', '084', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (145, '084-100', 100, 'CS_FIN', '084', 'MANAGER', N'Himani Sharma', N'himani.sharma@hruc.ac.uk'),
    (145, '084-100', 100, 'CS_FIN', '084', 'ASSISTANT_DIRECTOR', N'Louisa Reilly', N'Louisa.Reilly@hruc.ac.uk'),
    (145, '084-100', 100, 'CS_FIN', '084', 'DIRECTOR', N'Yomi Okunola (CFO)', N'yomi.okunola@hruc.ac.uk'),
    (146, '083-100', 100, 'CS_FIN', '083', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (146, '083-100', 100, 'CS_FIN', '083', 'ASSISTANT_DIRECTOR', N'Matthew Hunt', N'Matt.Hunt@hruc.ac.uk'),
    (146, '083-100', 100, 'CS_FIN', '083', 'DIRECTOR', N'Yomi Okunola (CFO)', N'yomi.okunola@hruc.ac.uk'),
    (147, '077-100', 100, 'CS_IT', '077', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (147, '077-100', 100, 'CS_IT', '077', 'ASSISTANT_DIRECTOR', N'Sanchit Khandelwal', N'Sanchit.Khandelwal@hruc.ac.uk'),
    (147, '077-100', 100, 'CS_IT', '077', 'DIRECTOR', N'Alex Denley (COO)', N'Alex.Denley@hruc.ac.uk'),
    (148, '090-100', 100, 'CS_POD', '090', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (148, '090-100', 100, 'CS_POD', '090', 'ASSISTANT_DIRECTOR', N'Melissa Gomez', N'Melissa.Gomez@hruc.ac.uk'),
    (148, '090-100', 100, 'CS_POD', '090', 'DIRECTOR', N'Julie Amory (CPO)', N'julie.amory@hruc.ac.uk'),
    (149, '090-100', 100, 'CS_POD', '090', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (149, '090-100', 100, 'CS_POD', '090', 'ASSISTANT_DIRECTOR', N'Julie Atkins', N'julie.atkins@hruc.ac.uk'),
    (149, '090-100', 100, 'CS_POD', '090', 'DIRECTOR', N'Julie Amory (CPO)', N'julie.amory@hruc.ac.uk'),
    (150, '072-100', 100, 'CS_QUAL', '072', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (150, '072-100', 100, 'CS_QUAL', '072', 'MANAGER', N'Shelley Cawley', N'shelley.cawley@hruc.ac.uk'),
    (150, '072-100', 100, 'CS_QUAL', '072', 'DIRECTOR', N'Alex Denley (COO)', N'Alex.Denley@hruc.ac.uk'),
    (151, '087-100', 100, 'GR_TAS', '087', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (151, '087-100', 100, 'GR_TAS', '087', 'MANAGER', N'Tanya Poolman', N'tanya.poolman@hruc.ac.uk'),
    (151, '087-100', 100, 'GR_TAS', '087', 'ASSISTANT_DIRECTOR', N'Liam Plumbridge', N'Liam.Plumridge@hruc.ac.uk'),
    (151, '087-100', 100, 'GR_TAS', '087', 'DIRECTOR', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (152, '016-100', 100, 'CS_DIRSS', '016', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (152, '016-100', 100, 'CS_DIRSS', '016', 'ASSISTANT_DIRECTOR', N'Emily Page', NULL),
    (152, '016-100', 100, 'CS_DIRSS', '016', 'DIRECTOR', N'Kiran Rami', N'kiran.rami@hruc.ac.uk'),
    (153, '043-100', 100, 'CS_EXEC', '043', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (153, '043-100', 100, 'CS_EXEC', '043', 'ASSISTANT_DIRECTOR', N'Dylan McTaggart', N'dylan.mctaggart@hruc.ac.uk'),
    (153, '043-100', 100, 'CS_EXEC', '043', 'DIRECTOR', N'Keith Smith', N'keith.smith@hruc.ac.uk'),
    (154, '061-600', 600, 'UC_ELTFLS', '061', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (154, '061-600', 600, 'UC_ELTFLS', '061', 'MANAGER', N'Christopher McLead', N'chris.mcleod@hruc.ac.uk'),
    (154, '061-600', 600, 'UC_ELTFLS', '061', 'ASSISTANT_DIRECTOR', N'Nadia Khan', N'nadia.khan@hruc.ac.uk'),
    (154, '061-600', 600, 'UC_ELTFLS', '061', 'DIRECTOR', N'Clive Hodge', N'clive.hodge@hruc.ac.uk'),
    (155, '082-100', 100, 'CS_IT', '082', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (155, '082-100', 100, 'CS_IT', '082', 'ASSISTANT_DIRECTOR', N'Sanchit Khandelwal', N'Sanchit.Khandelwal@hruc.ac.uk'),
    (155, '082-100', 100, 'CS_IT', '082', 'DIRECTOR', N'Alex Denley (COO)', N'Alex.Denley@hruc.ac.uk'),
    (156, '083-100', 100, 'CS_FUND', '083', 'FINANCE_BP', N'Malini Basu Sanyal', N'Malini.BasuSanyal@hruc.ac.uk'),
    (156, '083-100', 100, 'CS_FUND', '083', 'ASSISTANT_DIRECTOR', N'Matthew Hunt', N'Matt.Hunt@hruc.ac.uk'),
    (156, '083-100', 100, 'CS_FUND', '083', 'DIRECTOR', N'Yomi Okunola (CFO)', N'yomi.okunola@hruc.ac.uk');

-- Example for later manual migration of an unmatched name:
-- UPDATE #AssignmentSeed SET CandidateUPN = N'correct.user@hruc.ac.uk'
-- WHERE SourcePerson = N'Ami Shaik' AND CandidateUPN IS NULL;
-- Rerun the whole seed after the corresponding SecurityPrincipal account exists.

-- Resolve the *complete* organisational scope and person against existing keys.
-- COUNT + MIN deliberately avoids silently choosing among duplicate identities.
IF OBJECT_ID('tempdb..#Resolution') IS NOT NULL DROP TABLE #Resolution;
SELECT
    s.*,
    org.LocationDepartmentCostCentreId,
    rt.ResponsibilityTypeId,
    CASE WHEN s.CandidateUPN IS NOT NULL THEN byupn.SecurityPrincipalId
         ELSE byname.SecurityPrincipalId END AS SecurityPrincipalId,
    CASE
      WHEN UPPER(LTRIM(RTRIM(s.SourcePerson))) IN ('TBC','TBD','N/A')
        THEN N'PENDING: person not specified'
      WHEN org.MatchCount = 0 THEN N'PENDING: LDCC not found'
      WHEN org.MatchCount > 1 THEN N'PENDING: ambiguous LDCC key'
      WHEN rt.MatchCount = 0 THEN N'PENDING: responsibility type not found'
      WHEN rt.MatchCount > 1 THEN N'PENDING: ambiguous responsibility type'
      WHEN s.CandidateUPN IS NOT NULL AND byupn.MatchCount = 0
        THEN N'PENDING: candidate UPN not found as active user'
      WHEN s.CandidateUPN IS NOT NULL AND byupn.MatchCount > 1
        THEN N'PENDING: ambiguous UPN'
      WHEN s.CandidateUPN IS NULL AND byname.MatchCount = 0
        THEN N'PENDING: user identity / UPN missing'
      WHEN s.CandidateUPN IS NULL AND byname.MatchCount > 1
        THEN N'PENDING: ambiguous DisplayName; supply UPN'
      ELSE N'READY'
    END AS ResolutionStatus
INTO #Resolution
FROM #AssignmentSeed s
OUTER APPLY (
    SELECT COUNT_BIG(*) AS MatchCount,
           MIN(m.LocationDepartmentCostCentreId) AS LocationDepartmentCostCentreId
    FROM staffing.LocationDepartmentCostCentre m
    JOIN staffing.Location l ON l.LocationId = m.LocationId
    JOIN staffing.Department d ON d.DepartmentId = m.DepartmentId
    JOIN staffing.CostCentre c ON c.CostCentreId = m.CostCentreId
    WHERE l.LocationCode = s.LocationCode
      AND d.DepartmentCode = s.DepartmentCode
      AND c.CostCentreCode = s.CostCentreCode
) org
OUTER APPLY (
    SELECT COUNT_BIG(*) AS MatchCount,
           MIN(t.ResponsibilityTypeId) AS ResponsibilityTypeId
    FROM staffing.ResponsibilityType t
    WHERE t.ResponsibilityCode = s.ResponsibilityCode
) rt
OUTER APPLY (
    SELECT COUNT_BIG(*) AS MatchCount,
           MIN(p.SecurityPrincipalId) AS SecurityPrincipalId
    FROM security.SecurityPrincipal p
    WHERE p.PrincipalType = 'User' AND p.IsActive = 1
      AND p.PrincipalName = s.CandidateUPN
) byupn
OUTER APPLY (
    SELECT COUNT_BIG(*) AS MatchCount,
           MIN(p.SecurityPrincipalId) AS SecurityPrincipalId
    FROM security.SecurityPrincipal p
    WHERE p.PrincipalType = 'User' AND p.IsActive = 1
      AND p.DisplayName = s.SourcePerson
) byname;

-- Structural failures are not "name mismatches": stop rather than silently
-- deploying incomplete/cross-organisational references.
IF EXISTS (
    SELECT 1 FROM #Resolution
    WHERE ResolutionStatus IN (
        N'PENDING: LDCC not found',
        N'PENDING: ambiguous LDCC key',
        N'PENDING: responsibility type not found',
        N'PENDING: ambiguous responsibility type'
    )
)
BEGIN
    SELECT ExcelRow, CostSite, DepartmentCode, ResponsibilityCode,
           SourcePerson, ResolutionStatus
    FROM #Resolution
    WHERE ResolutionStatus IN (
        N'PENDING: LDCC not found',
        N'PENDING: ambiguous LDCC key',
        N'PENDING: responsibility type not found',
        N'PENDING: ambiguous responsibility type'
    )
    ORDER BY ExcelRow, ResponsibilityCode;
    THROW 52202, 'Organisational key/type resolution failed. No assignments inserted.', 1;
END;

DECLARE @Inserted INT = 0;
BEGIN TRY
  BEGIN TRANSACTION;

  ;WITH Resolved AS (
      SELECT r.*,
         ROW_NUMBER() OVER (
             PARTITION BY r.LocationDepartmentCostCentreId,
                          r.ResponsibilityTypeId, r.SecurityPrincipalId
             ORDER BY r.ExcelRow, r.SourcePerson
         ) AS SourceRank
      FROM #Resolution r
      WHERE r.ResolutionStatus = N'READY'
  )
  INSERT INTO staffing.LDCCResponsibilityAssignment
   (LocationDepartmentCostCentreId, ResponsibilityTypeId,
    SecurityPrincipalId, SourceReference)
  SELECT r.LocationDepartmentCostCentreId, r.ResponsibilityTypeId,
         r.SecurityPrincipalId,
         CONCAT(N'CostCentre workbook v1.0 row ', r.ExcelRow)
  FROM Resolved r
  WHERE r.SourceRank = 1
    -- Do not reinsert a previously closed/inactive assignment on later deploys.
    AND NOT EXISTS (
      SELECT 1 FROM staffing.LDCCResponsibilityAssignment a WITH (UPDLOCK,HOLDLOCK)
      WHERE a.LocationDepartmentCostCentreId = r.LocationDepartmentCostCentreId
        AND a.ResponsibilityTypeId = r.ResponsibilityTypeId
        AND a.SecurityPrincipalId = r.SecurityPrincipalId
        -- Match any historical assignment, not only currently active rows.
        -- A DACPAC re-publish must NOT resurrect a deactivated assignment.
    );

  SET @Inserted = @@ROWCOUNT;
  COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;

-- Deployment summary. Ready includes duplicate source rows that will be
-- deduplicated; inserted count is idempotent (usually zero on rerun).
SELECT
  COUNT(*) AS SourcePersonRows,
  SUM(CASE WHEN ResolutionStatus = N'READY' THEN 1 ELSE 0 END) AS ResolvedSourceRows,
  SUM(CASE WHEN ResolutionStatus <> N'READY' THEN 1 ELSE 0 END) AS PendingSourceRows,
  @Inserted AS NewAssignmentsInserted
FROM #Resolution;

-- All unmatched records are shown rather than fabricated or dropped silently.
SELECT ExcelRow, CostSite, LocationCode, DepartmentCode, CostCentreCode,
       ResponsibilityCode, SourcePerson, CandidateUPN, ResolutionStatus
FROM #Resolution
WHERE ResolutionStatus <> N'READY'
ORDER BY ExcelRow, ResponsibilityCode, SourcePerson;

-- Example validation against known Excel scope:
-- SELECT t.ResponsibilityCode, p.DisplayName, p.PrincipalName
-- FROM staffing.LDCCResponsibilityAssignment a
-- JOIN staffing.LocationDepartmentCostCentre m
--   ON m.LocationDepartmentCostCentreId = a.LocationDepartmentCostCentreId
-- JOIN staffing.Location l ON l.LocationId = m.LocationId
-- JOIN staffing.Department d ON d.DepartmentId = m.DepartmentId
-- JOIN staffing.CostCentre c ON c.CostCentreId = m.CostCentreId
-- JOIN staffing.ResponsibilityType t ON t.ResponsibilityTypeId = a.ResponsibilityTypeId
-- JOIN security.SecurityPrincipal p ON p.SecurityPrincipalId = a.SecurityPrincipalId
-- WHERE l.LocationCode = 100 AND d.DepartmentCode = 'CS_POD'
--   AND c.CostCentreCode = '090' AND a.IsActive = 1 AND a.EffectiveToUtc IS NULL
-- ORDER BY t.DisplayOrder, p.DisplayName;
