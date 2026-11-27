
-- HRUC Staffing Migration | CostCentre Name Corrections
-- Version: v0.3
-- No DELETE. No INSERT. Update existing records only.

SET NOCOUNT ON;
SET XACT_ABORT ON;

BEGIN TRY
    BEGIN TRANSACTION;

    UPDATE T
    SET
        T.[CostCentreName] = S.[CostCentreName],
        T.[ModifiedUtc] = SYSUTCDATETIME()
    FROM staffing.[CostCentre] T
    INNER JOIN (
        VALUES
            ('026', N'Commercial'),
            ('030', N'Commercial'),
            ('043', N'N/A'),
            ('077', N'N/A')
    ) S ([CostCentreCode], [CostCentreName])
        ON T.[CostCentreCode] = S.[CostCentreCode]
    WHERE T.[CostCentreName] <> S.[CostCentreName];

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;

    THROW;
END CATCH;

GO
