using System.Data;
using HRUC.BusinessCommunications.Configuration;
using HRUC.BusinessCommunications.Interfaces;
using HRUC.BusinessCommunications.Models;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

public class ReturnedRequestReminderToRequester : IReturnedRequestReminderToRequester
{
    private readonly ILogger<ReturnedRequestReminderToRequester> _logger;
    private readonly IWeeklyFinanceNotification _weeklyFinanceNotification;
    private readonly ReturnedRequestReminderOptions _options;
    private readonly ISqlDbHelper _sqlDbHelper;
    private readonly IApiHelper _apiHelper;

    public ReturnedRequestReminderToRequester(
        ILogger<ReturnedRequestReminderToRequester> logger,
        IWeeklyFinanceNotification weeklyFinanceNotification,
        IOptions<ReturnedRequestReminderOptions> options,
        ISqlDbHelper sqlDbHelper,
        IApiHelper apiHelper)
    {
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        _weeklyFinanceNotification = weeklyFinanceNotification ?? throw new ArgumentNullException(nameof(weeklyFinanceNotification));
        _options = options.Value ?? throw new ArgumentNullException(nameof(options));
        _sqlDbHelper = sqlDbHelper ?? throw new ArgumentNullException(nameof(sqlDbHelper));
        _apiHelper = apiHelper ?? throw new ArgumentNullException(nameof(apiHelper));
    }

    public async Task<bool> SendReturnedRequestReminderToRequester(CancellationToken cancellationToken = default)
    {
        if (!_options.Enabled)
        {
            _logger.LogInformation("Returned request reminder is disabled. Skipping this timer invocation.");
            return false;
        }

        var slaDate = DateTime.UtcNow.AddDays(-7).ToString("yyyy-MM-ddTHH:mm:ss");

        var responseReturnedRequests =  await GetReturnedRequests(slaDate, cancellationToken);
        
        if (!responseReturnedRequests.Any())
        {
            _logger.LogInformation("No returned requests found for the date older than {SlaDate}.", slaDate);
            return false;
        }

        foreach(var request in responseReturnedRequests)
        {
            var notification = new LogicAppNotificationRequest
            {
                TemplateKey = _options.TemplateName,

                To = new List<string> { request.PrincipalName },

                TemplateData = new LogicAppTemplateData
                {
                    RequestId=$"TSR-{request.StaffingRequestId.PadLeft(5, '0')}",
                    DescriptionLink=$"{_options.PortalBaseUrl}/temporary-staffing/requests/{request.StaffingRequestId}"
                }
            };

            var result = await _apiHelper.PostJsonAsync<LogicAppNotificationRequest>(
                                                    _options.LogicAppUrl,
                                                    notification,
                                                    cancellationToken);
        }

        
        return await Task.FromResult(true);

    }

    
    private async Task<IEnumerable<GetReturnedRequestsData>> GetReturnedRequests(string slaDate, CancellationToken cancellationToken)
    {
        var returnedRequests = await _sqlDbHelper.QueryAsync<GetReturnedRequestsData>(
    sql: """
        SELECT
            sr.StaffingRequestId
            ,FORMAT(sr.CreatedUtc AT TIME ZONE 'UTC' AT TIME ZONE 'GMT Standard Time', 'dd/MM/yyyy HH:mm', 'en-GB') AS CreatedDate
            ,sp.DisplayName
            ,sp.PrincipalName
            ,s.StatusName
            ,FORMAT(srh.ChangedUtc AT TIME ZONE 'UTC' AT TIME ZONE 'GMT Standard Time', 'dd/MM/yyyy HH:mm', 'en-GB') AS ChangedDate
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
        WHERE s.StatusCode = 'RETURNED' AND srh.ChangedUtc < @SlaDate;
        """,
        parameters: new { SlaDate = slaDate },
        commandType: CommandType.Text,
        cancellationToken: cancellationToken);
        
        if (returnedRequests == null || !returnedRequests.Any())
        {
            _logger.LogInformation("No returned requests found for the specified date range.");
            return new List<GetReturnedRequestsData>();
        }
        
        return returnedRequests;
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