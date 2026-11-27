namespace HRUC.BusinessCommunications.Configuration;

public sealed class WeeklyFinanceNotificationOptions
{
    public const string SectionName = "BusinessCommunications:WeeklyFinanceNotification";

    public bool Enabled { get; set; } = true;
    public string Schedule { get; set; } = "0 0 9 * * 1";
    public string TemplateName { get; set; } = "WeeklyFinanceNotification";
    public string LogicAppUrl { get; set; } = string.Empty;
    public string ToRecipients { get; set; } = string.Empty;
    public string CcRecipients { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
}
