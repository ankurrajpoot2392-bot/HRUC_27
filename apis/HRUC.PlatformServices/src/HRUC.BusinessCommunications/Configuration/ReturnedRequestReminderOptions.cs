namespace HRUC.BusinessCommunications.Configuration;

public sealed class ReturnedRequestReminderOptions
{
    public const string SectionName = "BusinessCommunications:ReturnedRequestReminder";

    public bool Enabled { get; set; } = true;
    public string Schedule { get; set; } = "0 0 9 * * 1";
    public string TemplateName { get; set; } = "AGENCY_STAFFING_RETURNED_REQUEST_REMINDER";
    public string LogicAppUrl { get; set; } = string.Empty;
    public string PortalBaseUrl { get; set; } = string.Empty;

}