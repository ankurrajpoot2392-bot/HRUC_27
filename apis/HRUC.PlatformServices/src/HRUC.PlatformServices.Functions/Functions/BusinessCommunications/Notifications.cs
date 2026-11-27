using System;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using HRUC.BusinessCommunications.Configuration;
using HRUC.BusinessCommunications.Services;
using HRUC.BusinessCommunications.Interfaces;
using HRUC.LoggingAndAudit.Interfaces;
using HRUC.LoggingAndAudit.Models;

namespace HRUC.PlatformServices.Functions;

public class Notifications
{
    private readonly ILogger _logger;
    private readonly IWeeklyFinanceNotification _weeklyFinanceNotification;
    private readonly IReturnedRequestReminderToRequester _returnedRequestReminder;
    private readonly ISubmittedRequestReminderToFinanceReviewers _submittedRequestReminder;
    private readonly IWeeklyBudgetHolderSummary _weeklyBudgetHolderSummary;
    private readonly IPlatformEventWriter _platformEventWriter;
    private readonly ISqlDbHelper _sqlDbHelper;
    private readonly WeeklyFinanceNotificationOptions _options;
    private readonly ReturnedRequestReminderOptions _returnedRequestReminderOptions;

    public Notifications(
        IWeeklyFinanceNotification weeklyFinanceNotification,
        IReturnedRequestReminderToRequester returnedRequestReminder,
        ISubmittedRequestReminderToFinanceReviewers submittedRequestReminder,
        IWeeklyBudgetHolderSummary weeklyBudgetHolderSummary,
        IPlatformEventWriter platformEventWriter,
        ISqlDbHelper sqlDbHelper,
        ILoggerFactory loggerFactory,
        IOptions<WeeklyFinanceNotificationOptions> options,
        IOptions<ReturnedRequestReminderOptions> returnedRequestReminderOptions)
    {
        _weeklyFinanceNotification = weeklyFinanceNotification;
        _returnedRequestReminder = returnedRequestReminder;
        _submittedRequestReminder = submittedRequestReminder;
        _weeklyBudgetHolderSummary = weeklyBudgetHolderSummary;
        _platformEventWriter = platformEventWriter;
        _sqlDbHelper = sqlDbHelper;
        _logger = loggerFactory.CreateLogger<Notifications>();
        _options = options.Value;
        _returnedRequestReminderOptions = returnedRequestReminderOptions.Value;
    }

    [Function("WeeklyFinanceNotification")]
    public async Task WeeklyFinanceNotification([TimerTrigger("%BusinessCommunications_WeeklyFinanceNotification_Schedule%")] TimerInfo myTimer, FunctionContext context)
    {
        if (!_options.Enabled)
        {
            _logger.LogInformation("Weekly finance notification is disabled. Skipping this timer invocation.");
            return;
        }

        string functionName = context.FunctionDefinition.Name;
        string fullyQualifiedName = context.FunctionDefinition.EntryPoint;
        string invocationId = context.InvocationId;
        
        _logger.LogInformation("C# Timer trigger function executed at: {executionTime}", DateTime.Now);
        
        _logger.LogInformation(
        "Executing {FunctionName} | EntryPoint: {EntryPoint} | InvocationId: {InvocationId} | Time: {ExecutionTime}",
        functionName,
        fullyQualifiedName,
        invocationId,
        DateTime.Now);

        //await _platformEventWriter.WriteAsync(BuildPlatformEvent(functionName, fullyQualifiedName, invocationId), context.CancellationToken);

        await _weeklyFinanceNotification.SendWeeklyEmailNotification(context.CancellationToken);
        
        if (myTimer.ScheduleStatus is not null)
        {
            _logger.LogInformation("Next timer schedule at: {nextSchedule}", myTimer.ScheduleStatus.Next);
        }
    }

    [Function("SendReturnedRequestReminderToRequester")]
    public async Task SendReturnedRequestReminderToRequester([TimerTrigger("%BusinessCommunications_SendReturnedRequestReminderToRequester_Schedule%")] TimerInfo myTimer, FunctionContext context)
    {
        if (!_returnedRequestReminderOptions.Enabled)
        {
            _logger.LogInformation("Returned request reminder is disabled. Skipping this timer invocation.");
            return;
        }

        string functionName = context.FunctionDefinition.Name;
        string fullyQualifiedName = context.FunctionDefinition.EntryPoint;
        string invocationId = context.InvocationId;
        
        _logger.LogInformation("C# Timer trigger function executed at: {executionTime}", DateTime.Now);
        
        _logger.LogInformation(
        "Executing {FunctionName} | EntryPoint: {EntryPoint} | InvocationId: {InvocationId} | Time: {ExecutionTime}",
        functionName,
        fullyQualifiedName,
        invocationId,
        DateTime.Now);

        //await _platformEventWriter.WriteAsync(BuildPlatformEvent(functionName, fullyQualifiedName, invocationId), context.CancellationToken);

        await _returnedRequestReminder.SendReturnedRequestReminderToRequester(context.CancellationToken);
        
        if (myTimer.ScheduleStatus is not null)
        {
            _logger.LogInformation("Next timer schedule at: {nextSchedule}", myTimer.ScheduleStatus.Next);
        }
    }

    [Function("SendSubmittedRequestReminderToFinanceReviewers")]
    public Task SendSubmittedRequestReminderToFinanceReviewers(
        [TimerTrigger("%BusinessCommunications_SendSubmittedRequestReminderToFinanceReviewers_Schedule%")] TimerInfo timer,
        CancellationToken cancellationToken) =>
        _submittedRequestReminder.SendSubmittedRequestReminderToFinanceReviewers(cancellationToken);

    [Function("WeeklyBudgetHolderSummary")]
    public Task WeeklyBudgetHolderSummary(
        [TimerTrigger("%BusinessCommunications_WeeklyBudgetHolderSummary_Schedule%", UseMonitor = true)] TimerInfo timer,
        CancellationToken cancellationToken)
    {
        var scheduledTime = timer.ScheduleStatus?.Next is { } next
            ? new DateTimeOffset(next)
            : DateTimeOffset.UtcNow;
        return _weeklyBudgetHolderSummary.SendWeeklySummary(scheduledTime, cancellationToken);
    }

    private PlatformEvent BuildPlatformEvent(string functionName, string fullyQualifiedName, string invocationId)
    {
        return new PlatformEvent
        {
            EventId = Guid.NewGuid().ToString(),
            EventType = EventType.AuditEvent,
            TimeGenerated = DateTime.UtcNow,
            IsAudit = false
        };
    }
}
