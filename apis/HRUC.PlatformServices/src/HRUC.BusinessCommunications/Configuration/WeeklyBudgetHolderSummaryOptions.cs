namespace HRUC.BusinessCommunications.Configuration;

public sealed class WeeklyBudgetHolderSummaryOptions
{
    public const string SectionName = "BusinessCommunications:WeeklyBudgetHolderSummary";

    public bool Enabled { get; set; } = true;
    public string TemplateName { get; set; } = "AGENCY_STAFFING_WEEKLY_BUDGET_HOLDER_SUMMARY";
    public string LogicAppUrl { get; set; } = string.Empty;
}
