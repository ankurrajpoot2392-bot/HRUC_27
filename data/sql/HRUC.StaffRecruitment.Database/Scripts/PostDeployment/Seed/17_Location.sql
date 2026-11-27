-- HRUC staffing reference data v0.2 | Location
-- AUTHORITATIVE SOURCE: Cost Centres with Dept, College Mapping v1.0.xlsx
-- No historical/legacy mapping union. No DELETE.
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @Source TABLE (LocationCode INT PRIMARY KEY, LocationName NVARCHAR(100) NOT NULL);
INSERT INTO @Source VALUES
 (100, N'Uxbridge'),
 (110, N'Institute of Technology'),
 (200, N'Harrow on the Hill'),
 (500, N'Richmond'),
 (600, N'Barra Hall');
BEGIN TRY
 BEGIN TRANSACTION;
 INSERT INTO staffing.Location (LocationCode, LocationName) SELECT S.LocationCode, S.LocationName FROM @Source S WHERE NOT EXISTS (SELECT 1 FROM staffing.Location T WITH (UPDLOCK,HOLDLOCK) WHERE T.LocationCode=S.LocationCode);
 COMMIT TRANSACTION;
END TRY
BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
 THROW;
END CATCH;

GO