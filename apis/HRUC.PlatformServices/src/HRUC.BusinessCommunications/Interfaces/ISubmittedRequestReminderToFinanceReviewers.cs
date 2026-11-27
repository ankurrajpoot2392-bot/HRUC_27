namespace HRUC.BusinessCommunications.Interfaces;

public interface ISubmittedRequestReminderToFinanceReviewers
{
    Task SendSubmittedRequestReminderToFinanceReviewers(CancellationToken cancellationToken = default);
}
