namespace HRUC.BusinessCommunications.Configuration;

public sealed class SqlDatabaseOptions
{
    public const string SectionName = "SqlDatabase";

    public string ConnectionString { get; set; } = string.Empty;
    public int CommandTimeoutSeconds { get; set; } = 60;
}
