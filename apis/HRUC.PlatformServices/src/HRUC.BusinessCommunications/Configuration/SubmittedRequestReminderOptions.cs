namespace HRUC.BusinessCommunications.Configuration;

public sealed class SubmittedRequestReminderOptions
{
    public const string SectionName = "BusinessCommunications:SubmittedRequestReminder";

    public bool Enabled { get; set; } = true;
    public string TemplateName { get; set; } = "AGENCY_STAFFING_SUBMITTED_REQUEST_REMINDER";
    public string LogicAppUrl { get; set; } = string.Empty;
    public string PortalBaseUrl { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
}
