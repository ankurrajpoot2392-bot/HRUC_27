using HRUC.BusinessCommunications.Interfaces;
using HRUC.BusinessCommunications.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using HRUC.LoggingAndAudit.Interfaces;
using HRUC.BusinessCommunications.Models;
using HRUC.BusinessCommunications.Helpers;
using System.Data;

namespace HRUC.BusinessCommunications.Services;

public class WeeklyFinanceNotification : IWeeklyFinanceNotification
{
    private readonly IPlatformEventWriter _platformEventWriter;
    private readonly ISqlDbHelper _sqlDbHelper;
    private readonly ILogger _logger;
    private readonly WeeklyFinanceNotificationOptions _options;
    private readonly IApiHelper _apiHelper;

    public WeeklyFinanceNotification(
        IPlatformEventWriter platformEventWriter,
        ISqlDbHelper sqlDbHelper,
        IApiHelper apiHelper,
        ILoggerFactory loggerFactory,
        IOptions<WeeklyFinanceNotificationOptions> options)
    {
        _platformEventWriter = platformEventWriter;
        _sqlDbHelper = sqlDbHelper;
        _logger = loggerFactory.CreateLogger<WeeklyFinanceNotification>();
        _options = options.Value;
        _apiHelper = apiHelper;
    }
    public async Task<bool> SendWeeklyEmailNotification(CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        if (!_options.Enabled)
        {
            _logger.LogInformation("Weekly finance notification is disabled.");
            return false;
        }

        var fromDate = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss");
        var fromDateddMMyyyy = DateTime.UtcNow.ToString("dd/MM/yyyy");
        var toDate = DateTime.UtcNow.AddDays(-7).ToString("yyyy-MM-ddTHH:mm:ss");
        var toDateddMMyyyy = DateTime.UtcNow.AddDays(-7).ToString("dd/MM/yyyy");

        var responseFinanceNotificationData =  await GetFinanceNotificationData(fromDate, toDate, cancellationToken);
        
        if (!responseFinanceNotificationData.Any())
        {
            _logger.LogInformation("No finance notification data found for the specified date range {FromDate} to {ToDate}.", fromDate, toDate);
            return false;
        }

        var principalIds = await GetAllPrincipalIdsFor(_options.Role, cancellationToken);

        // Convert entities into Excel
        byte[] excelBytes = ExcelExportHelper.ToExcel<FinanceNotificationData>(
            responseFinanceNotificationData,
            "Weekly Finance Report");
        string base64Content = Convert.ToBase64String(excelBytes);

        string fileName =
            $"HRUC_Finance_{DateTime.UtcNow:yyyyMMdd_HHmmss}.xlsx";

        var notification = new LogicAppNotificationRequest
        {
            TemplateKey = _options.TemplateName,

            To = _options.ToRecipients.Split(';').Select(s => s.Trim()).ToList(),

            Cc = principalIds,

            Attachments = [new LogicAppAttachment
            {
                FileName = fileName,
                Url = string.Empty,
                ContentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                ContentBase64 = base64Content
            }],

            TemplateData = new LogicAppTemplateData
            {
                ReportDate = DateTime.UtcNow.ToString("dd/MM/yyyy"),
                StartDate = fromDateddMMyyyy,
                EndDate = toDateddMMyyyy
            }
        };

        var result = await _apiHelper.PostJsonAsync<LogicAppNotificationRequest>(
                                                _options.LogicAppUrl,
                                                notification,
                                                cancellationToken);
        return await Task.FromResult(true);

        
    }

    private async Task<IEnumerable<FinanceNotificationData>> GetFinanceNotificationData(string fromDate, string toDate, CancellationToken cancellationToken)
    {
        var financeNotifications = await _sqlDbHelper.QueryAsync<FinanceNotificationData>(
    sql: """
        SELECT
            sr.StaffingRequestId
            ,FORMAT(sr.CreatedUtc AT TIME ZONE 'UTC' AT TIME ZONE 'GMT Standard Time', 'dd/MM/yyyy HH:mm', 'en-GB') AS CreatedDate
            ,sp.DisplayName
            ,sp.PrincipalName
            ,s.StatusName
            ,FORMAT(srh.ChangedUtc AT TIME ZONE 'UTC' AT TIME ZONE 'GMT Standard Time', 'dd/MM/yyyy HH:mm', 'en-GB') AS ChangedDate
            ,hc.HRUCCode
            ,sc.StaffCategoryName
            ,p.PositionName
            ,sr.JobCount
            ,d.DepartmentName
            ,COALESCE(NULLIF(r.ReasonName, ''), sr.OtherReason) AS Reason
            ,sr.WeeklyHours
            ,srh.ApprovedFrom
            ,srh.ApprovedTo
            ,en.InternalRate
            ,en.InternalRateUnit
            ,en.ExternalRate
            ,en.ExternalRateUnit
        FROM [staffing].[StaffingRequest] sr
        INNER JOIN [security].[SecurityPrincipal] sp
            ON sr.RequesterPrincipalId = sp.SecurityPrincipalId
        CROSS APPLY (
            SELECT TOP (1) *
            FROM [staffing].[StaffingRequestStatusHistory] h
            WHERE h.StaffingRequestId = sr.StaffingRequestId
            ORDER BY h.ChangedUtc DESC
        ) srh
        INNER JOIN [staffing].[Status] s
            ON srh.StatusId = s.StatusId
        INNER JOIN [staffing].[HRUCCode] hc
            ON sr.StaffingRequestId = hc.StaffingRequestId
        INNER JOIN [staffing].[StaffCategory] sc
            ON sr.StaffCategoryId = sc.StaffCategoryId
        INNER JOIN [staffing].[Position] p
            ON sr.PositionId = p.PositionId
        INNER JOIN [staffing].[Department] d
            ON sr.DepartmentId = d.DepartmentId
        INNER JOIN [staffing].[Reason] r
            ON sr.ReasonId = r.ReasonId
        INNER JOIN [staffing].[EstablishmentNumber] en
            ON sr.EstablishmentNumberId = en.EstablishmentNumberId
        WHERE sr.CreatedUtc >= @FromDate
        AND sr.CreatedUtc < @ToDate;
        """,
        parameters: new { FromDate = fromDate, ToDate = toDate },
        commandType: CommandType.Text,
        cancellationToken: cancellationToken);
        
        if (financeNotifications == null || !financeNotifications.Any())
        {
            _logger.LogInformation("No finance notifications found for the specified date range.");
            return new List<FinanceNotificationData>();
        }
        
        // string htmlTable = HtmlTableHelper.BuildTable<FinanceNotificationData>(
        //     financeNotifications,
        //     "Weekly Staffing Finance Report");
        
        // return htmlTable;

        return financeNotifications;
    }

    private async Task<List<string>> GetAllPrincipalIdsFor(string role, CancellationToken cancellationToken)
    {
        var principalIds = await _sqlDbHelper.QueryAsync<string>(
            sql: """
                SELECT sp.PrincipalName
                FROM [security].[SecurityPrincipal] sp
                INNER JOIN [security].[PrincipalRole] pr
                    ON sp.SecurityPrincipalId = pr.SecurityPrincipalId
                INNER JOIN [security].[Role] r
                    ON pr.RoleId = r.RoleId
                WHERE r.RoleCode = @RoleCode;
                """,
            parameters: new { RoleCode = role },
            commandType: CommandType.Text,
            cancellationToken: cancellationToken);

        return principalIds.ToList();
    }

    
}
