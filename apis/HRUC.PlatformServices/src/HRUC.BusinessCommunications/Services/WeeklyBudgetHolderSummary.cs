using System.Globalization;
using System.Text.Json;
using HRUC.BusinessCommunications.Configuration;
using HRUC.BusinessCommunications.Helpers;
using HRUC.BusinessCommunications.Interfaces;
using HRUC.BusinessCommunications.Models;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace HRUC.BusinessCommunications.Services;

public sealed class WeeklyBudgetHolderSummary(
    ISqlDbHelper sqlDbHelper,
    IApiHelper apiHelper,
    ILogger<WeeklyBudgetHolderSummary> logger,
    IOptions<WeeklyBudgetHolderSummaryOptions> options) : IWeeklyBudgetHolderSummary
{
    private static readonly TimeZoneInfo UkTimeZone = TimeZoneInfo.FindSystemTimeZoneById("Europe/London");
    private readonly WeeklyBudgetHolderSummaryOptions _options = options.Value;

    public async Task SendWeeklySummary(DateTimeOffset scheduledTime, CancellationToken cancellationToken = default)
    {
        if (!_options.Enabled)
        {
            logger.LogInformation("Weekly budget-holder summary is disabled.");
            return;
        }

        var ukScheduledTime = TimeZoneInfo.ConvertTime(scheduledTime, UkTimeZone);
       
        var reportDate = DateOnly.FromDateTime(ukScheduledTime.DateTime);
        var startDate = reportDate.AddDays(-7);
        var endDate = reportDate.AddDays(-1);
        var startUtc = TimeZoneInfo.ConvertTimeToUtc(startDate.ToDateTime(TimeOnly.MinValue), UkTimeZone);
        var endUtc = TimeZoneInfo.ConvertTimeToUtc(reportDate.ToDateTime(TimeOnly.MinValue), UkTimeZone);
        var rows = await GetSummaryRows(startUtc, endUtc, cancellationToken);
        if (!rows.Any())
        {
            logger.LogInformation("No budget-holder summary data found for the specified date range {StartDate} to {EndDate}.", startDate, endDate);
            return;
        }

        var recipients = rows.GroupBy(row => row.RecipientId, StringComparer.OrdinalIgnoreCase).ToList();

        foreach (var recipient in recipients)
        {
            cancellationToken.ThrowIfCancellationRequested();

            var workbook = ExcelExportHelper.ToExcel(recipient, "Weekly Budget Holder Summary");

            var notification = new LogicAppNotificationRequest
            {
                TemplateKey = _options.TemplateName,
                To = [recipient.Key],
                Attachments =
                [
                    new LogicAppAttachment
                    {
                        FileName = $"HRUC_Budget_Holder_Summary_{reportDate.ToString("yyyyMMdd", CultureInfo.InvariantCulture)}.xlsx",
                        Url = string.Empty,
                        ContentType = ExcelExportHelper.ContentType,
                        ContentBase64 = Convert.ToBase64String(workbook)
                    }
                ],
                TemplateData = new LogicAppTemplateData
                {
                    ReportDate = reportDate.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture),
                    StartDate = startDate.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture),
                    EndDate = endDate.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture)
                }
            };
            var json = JsonSerializer.Serialize(
                notification, new JsonSerializerOptions(JsonSerializerDefaults.Web));

            logger.LogInformation("Notification JSON {Json}", json);
            await apiHelper.PostJsonAsync<LogicAppNotificationRequest>(_options.LogicAppUrl, notification, cancellationToken);
        }

        logger.LogInformation("Weekly budget-holder summaries queued for {RecipientCount} recipients for {StartDate} through {EndDate}.",
            recipients.Count, startDate, endDate);
    }

    private Task<IReadOnlyList<WeeklyBudgetHolderSummaryRow>> GetSummaryRows(
        DateTime startUtc, DateTime endUtc, CancellationToken cancellationToken) =>
        sqlDbHelper.QueryAsync<WeeklyBudgetHolderSummaryRow>(
            sql: """
                SELECT
                    CONCAT(cc.CostCentreCode, '-', l.LocationCode) AS CostCentreCode,
                    CONCAT('TSR-', RIGHT('00000' + CAST(sr.StaffingRequestId AS VARCHAR(20)), 5)) AS StaffingRequestId,
                    sp.DisplayName AS RequesterName,
                    sp.PrincipalName AS RequesterId,
                    sp2.DisplayName AS RecipientName,
                    sp2.PrincipalName AS RecipientId,
                    rt.ResponsibilityName AS RecipientResponsibility,
                    hc.HRUCCode,
                    s.StatusName,
                    sc.StaffCategoryName,
                    sr.JobTitle,
                    sr.JobCount,
                    d.DepartmentName,
                    CASE WHEN r.ReasonCode = 'OTHER'
                        THEN COALESCE(NULLIF(sr.OtherReason, ''), r.ReasonName)
                        ELSE r.ReasonName
                    END AS Reason,
                    sr.WeeklyHours,
                    srh.ApprovedFrom,
                    srh.ApprovedTo,
                    p.PositionName,
                    p.InternalRateMin,
                    p.InternalRateMax,
                    p.InternalRateUnit,
                    p.ExternalRateMin,
                    p.ExternalRateMax,
                    p.ExternalRateUnit
                FROM [staffing].[StaffingRequest] sr
                INNER JOIN [staffing].[EstablishmentNumber] en ON sr.EstablishmentNumberId = en.EstablishmentNumberId
                INNER JOIN [staffing].[LocationDepartmentCostCentre] ldcc ON en.LocationDepartmentCostCentreId = ldcc.LocationDepartmentCostCentreId
                INNER JOIN [staffing].[LDCCResponsibilityAssignment] ldccra ON ldcc.LocationDepartmentCostCentreId = ldccra.LocationDepartmentCostCentreId
                INNER JOIN [security].[SecurityPrincipal] sp2 ON ldccra.SecurityPrincipalId = sp2.SecurityPrincipalId
                INNER JOIN [staffing].[ResponsibilityType] rt ON ldccra.ResponsibilityTypeId = rt.ResponsibilityTypeId
                INNER JOIN [security].[SecurityPrincipal] sp ON sr.RequesterPrincipalId = sp.SecurityPrincipalId
                LEFT JOIN [staffing].[HRUCCode] hc ON sr.StaffingRequestId = hc.StaffingRequestId
                CROSS APPLY (
                    SELECT TOP (1) h.StatusId, h.ApprovedFrom, h.ApprovedTo
                    FROM [staffing].[StaffingRequestStatusHistory] h
                    WHERE h.StaffingRequestId = sr.StaffingRequestId
                    ORDER BY h.ChangedUtc DESC, h.StaffingRequestStatusHistoryId DESC
                ) srh
                INNER JOIN [staffing].[Status] s ON srh.StatusId = s.StatusId
                INNER JOIN [staffing].[StaffCategory] sc ON sr.StaffCategoryId = sc.StaffCategoryId
                INNER JOIN [staffing].[Department] d ON sr.DepartmentId = d.DepartmentId
                INNER JOIN [staffing].[Reason] r ON sr.ReasonId = r.ReasonId
                INNER JOIN [staffing].[Position] p ON sr.PositionId = p.PositionId
                INNER JOIN [staffing].[CostCentre] cc ON ldcc.CostCentreId = cc.CostCentreId
                INNER JOIN [staffing].[Location] l ON ldcc.LocationId = l.LocationId
                WHERE rt.ResponsibilityCode IN ('ASSISTANT_PRINCIPAL', 'PRINCIPAL', 'ASSISTANT_DIRECTOR', 'DIRECTOR')
                  AND rt.IsActive = 1
                  AND ldccra.IsActive = 1
                  AND ldccra.EffectiveFromUtc <= SYSUTCDATETIME()
                  AND (ldccra.EffectiveToUtc IS NULL OR ldccra.EffectiveToUtc > SYSUTCDATETIME())
                  AND sp2.IsActive = 1
                  AND sp2.PrincipalType = 'User'
                  AND sp2.PrincipalName <> ''
                  AND sr.CreatedUtc >= @ToDate
                  AND sr.CreatedUtc < @FromDate
                ORDER BY ldcc.CostCentreId, ldcc.LocationId, ldccra.SecurityPrincipalId, sr.StaffingRequestId, hc.HRUCCode;
                """,
            parameters: new { ToDate = startUtc, FromDate = endUtc },
            cancellationToken: cancellationToken);
}
