# HRUC.BusinessCommunications

Configuration is loaded by `HRUC.PlatformServices.Functions`, then registered by
`AddBusinessCommunications(builder.Configuration)` in its `Program.cs`.
The library consumes settings through `Microsoft.Extensions.Options.IOptions<T>`.

Fill in these sections in the Functions project's `appsettings.json` or override
them with environment variables:

```json
{
  "SqlDatabase": {
    "ConnectionString": "",
    "CommandTimeoutSeconds": 60
  },
  "BusinessCommunications": {
    "WeeklyFinanceNotification": {
      "Enabled": true,
      "Schedule": "0 0 9 * * 1",
      "TemplateName": "WeeklyFinanceNotification",
      "LogicAppUrl": "",
      "ToRecipients": "",
      "CcRecipients": "",
      "Subject": ""
    }
  }
}
```

`SqlDbHelper` uses `IOptions<SqlDatabaseOptions>`. A connection string is required
when the helper is resolved, and the timeout must be positive. The default timeout
is 60 seconds. Supply the connection string even when resolving the disabled
notification service, because that service depends on the helper.

`WeeklyFinanceNotification` uses `IOptions<WeeklyFinanceNotificationOptions>`.
Set `BusinessCommunications:WeeklyFinanceNotification:Enabled` to `false` to skip
notification processing, or `true` to allow it. The timer function checks this
setting before accessing invocation details or running the notification service;
the service also checks it when called directly. Disabled timer invocations log
that they were skipped. The timer listener remains scheduled and still requires
valid host storage and schedule settings.

The environment-variable override is
`BusinessCommunications__WeeklyFinanceNotification__Enabled`. Restart the app
after changing this setting because it is consumed through `IOptions<T>`.

To access settings in another service, inject the appropriate options:

```csharp
public MyService(IOptions<WeeklyFinanceNotificationOptions> options)
{
    var templateName = options.Value.TemplateName;
}
```

Environment-variable keys use double underscores, for example
`SqlDatabase__ConnectionString` and
`BusinessCommunications__WeeklyFinanceNotification__LogicAppUrl`.
Keep secrets in local settings or your configured secret provider.

The timer already references
`%BusinessCommunications_WeeklyFinanceNotification_Schedule%`. Keep that key in
the Functions host settings (`Values` in `local.settings.json`, or deployed app
settings); setting the worker's `appsettings.json` alone does not configure the
timer host. The sample schedule above runs Monday at 09:00 in the host's configured
timezone. `IOptions<T>` provides a cached value; restart the app after changing it.

## Submitted request reminder

`SendSubmittedRequestReminderToFinanceReviewers` sends one email per eligible
request on each run to active users assigned the configured `Role`.
Requests become eligible 48 elapsed hours after they enter Submitted status.
Resubmission restarts the 48-hour period.

Set `BusinessCommunications_SendSubmittedRequestReminderToFinanceReviewers_Schedule`
in the Functions host settings. For local runs, put it in `Values` in
`local.settings.json`. The Functions deployment pipeline sets it to
`0 0 9-17 * * 1-5`, which runs on the hour from 09:00 through 17:00 on weekdays
in the timer host's timezone.
The `Schedule` in `appsettings.json` records the default. Change the host
setting to adjust when the timer runs.

The worker settings are under `BusinessCommunications:SubmittedRequestReminder`.
Set `BusinessCommunications__SubmittedRequestReminder__Enabled` to `false`
to skip reminders. Leave `LogicAppUrl` or `PortalBaseUrl` blank to use the
corresponding value under the shared `Notification` section. Fill in either
field for a reminder-specific URL. Override the recipient role with
`BusinessCommunications__SubmittedRequestReminder__Role`.
Apply the database's post-deployment seed to install the
`AGENCY_STAFFING_SUBMITTED_REQUEST_REMINDER` email template.

## Weekly budget-holder summary

`WeeklyBudgetHolderSummary` sends one Excel workbook to each active budget
holder with requests for their current assignments. The report includes
requests created from midnight on the previous UK Thursday up to midnight
at the start of the current UK Thursday. The workbook includes every matching
row for the recipient across their assigned cost centres and locations.

Set `BusinessCommunications_WeeklyBudgetHolderSummary_Schedule` in the
Functions host settings. The local and deployment defaults are
`0 0 15,16 * * 4`. On an Azure host using UTC, the timer checks both Thursday
slots and runs the report only for the one that falls at 16:00 in London.

The worker settings are under `BusinessCommunications:WeeklyBudgetHolderSummary`.
An empty `LogicAppUrl` uses `Notification:LogicAppUrl`. Use
`BusinessCommunications__WeeklyBudgetHolderSummary__Enabled` to control
delivery. The database post-deployment script installs the
`AGENCY_STAFFING_WEEKLY_BUDGET_HOLDER_SUMMARY` email template.
