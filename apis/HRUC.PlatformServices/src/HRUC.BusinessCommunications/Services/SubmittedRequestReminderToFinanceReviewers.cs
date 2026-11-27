using System.Globalization;
using HRUC.BusinessCommunications.Configuration;
using HRUC.BusinessCommunications.Interfaces;
using HRUC.BusinessCommunications.Models;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace HRUC.BusinessCommunications.Services;

public sealed class SubmittedRequestReminderToFinanceReviewers(
    ISqlDbHelper sqlDbHelper,
    IApiHelper apiHelper,
    ILogger<SubmittedRequestReminderToFinanceReviewers> logger,
    IOptions<SubmittedRequestReminderOptions> options) : ISubmittedRequestReminderToFinanceReviewers
{
    private readonly SubmittedRequestReminderOptions _options = options.Value;

    public async Task SendSubmittedRequestReminderToFinanceReviewers(CancellationToken cancellationToken = default)
    {
        if (!_options.Enabled)
        {
            logger.LogInformation("Submitted request reminder is disabled. Skipping this timer invocation.");
            return;
        }

        var requestIds = await sqlDbHelper.QueryAsync<long>(
            sql: """
                SELECT sr.StaffingRequestId
                FROM [staffing].[StaffingRequest] sr
                INNER JOIN [staffing].[Status] s ON sr.StatusId = s.StatusId
                CROSS APPLY (
                    SELECT TOP (1) h.StatusId, h.ChangedUtc
                    FROM [staffing].[StaffingRequestStatusHistory] h
                    WHERE h.StaffingRequestId = sr.StaffingRequestId
                    ORDER BY h.ChangedUtc DESC, h.StaffingRequestStatusHistoryId DESC
                ) latest
                WHERE s.StatusCode = 'SUBMITTED'
                  AND latest.StatusId = sr.StatusId
                  AND latest.ChangedUtc <= DATEADD(HOUR, -48, SYSUTCDATETIME());
                """,
            cancellationToken: cancellationToken);

        if (requestIds.Count == 0)
        {
            logger.LogInformation("No staffing requests have been awaiting Finance review for at least 48 hours.");
            return;
        }

        var recipients = await sqlDbHelper.QueryAsync<string>(
            sql: """
                SELECT DISTINCT sp.PrincipalName
                FROM [security].[SecurityPrincipal] sp
                INNER JOIN [security].[PrincipalRole] pr ON sp.SecurityPrincipalId = pr.SecurityPrincipalId
                INNER JOIN [security].[Role] r ON pr.RoleId = r.RoleId
                WHERE r.RoleCode = @RoleCode
                  AND r.IsActive = 1
                  AND sp.IsActive = 1
                  AND sp.PrincipalType = 'User';
                """,
            parameters: new { RoleCode = _options.Role },
            cancellationToken: cancellationToken);

        if (recipients.Count == 0)
        {
            logger.LogWarning("No active users with role {RoleCode} were found for the submitted request reminder.", _options.Role);
            return;
        }

        var to = recipients.ToList();
        var portalBaseUrl = _options.PortalBaseUrl.TrimEnd('/');

        foreach (var requestId in requestIds)
        {
            var id = requestId.ToString(CultureInfo.InvariantCulture);
            var notification = new LogicAppNotificationRequest
            {
                TemplateKey = _options.TemplateName,
                To = to,
                TemplateData = new LogicAppTemplateData
                {
                    RequestId = $"TSR-{id.PadLeft(5, '0')}",
                    DescriptionLink = $"{portalBaseUrl}/temporary-staffing/requests/{id}"
                }
            };

            await apiHelper.PostJsonAsync(_options.LogicAppUrl, notification, cancellationToken);
        }

        logger.LogInformation("Submitted request reminders queued for {RequestCount} staffing requests.", requestIds.Count);
    }
}
