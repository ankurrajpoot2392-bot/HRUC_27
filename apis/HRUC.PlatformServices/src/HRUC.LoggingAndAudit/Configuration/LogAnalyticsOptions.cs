namespace HRUC.LoggingAndAudit.Configuration;

public sealed class LogAnalyticsOptions
{
    public const string SectionName = "LogAnalytics";

    public string DceEndpoint { get; set; } = string.Empty;

    public string DcrImmutableId { get; set; } = string.Empty;

    public string StreamName { get; set; } = string.Empty;
}