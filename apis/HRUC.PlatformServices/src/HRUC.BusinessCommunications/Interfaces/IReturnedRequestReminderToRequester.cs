namespace HRUC.BusinessCommunications.Interfaces;

public interface IReturnedRequestReminderToRequester
{
    Task<bool> SendReturnedRequestReminderToRequester(CancellationToken cancellationToken = default);
}