namespace HRUC.BusinessCommunications.Interfaces;

public interface IWeeklyFinanceNotification
{
    Task<bool> SendWeeklyEmailNotification(CancellationToken cancellationToken = default);
}
