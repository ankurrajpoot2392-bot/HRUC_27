CREATE FUNCTION [dbo].[fn_UTCToUKTime]
(
    @UtcDateTime DATETIME2
)
RETURNS DATETIME2         -- matches the CAST below
AS
BEGIN
    IF @UtcDateTime IS NULL RETURN NULL;

    RETURN CAST(
        @UtcDateTime AT TIME ZONE 'UTC'
                     AT TIME ZONE 'GMT Standard Time'
        AS DATETIME2
    );
END;
GO
