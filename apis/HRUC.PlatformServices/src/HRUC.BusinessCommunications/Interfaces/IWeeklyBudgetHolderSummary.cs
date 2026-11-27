namespace HRUC.BusinessCommunications.Interfaces;

public interface IWeeklyBudgetHolderSummary
{
    Task SendWeeklySummary(
        DateTimeOffset scheduledTime,
        CancellationToken cancellationToken = default);
}
