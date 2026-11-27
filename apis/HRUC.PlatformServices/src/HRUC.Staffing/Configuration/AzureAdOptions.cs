namespace HRUC.Staffing.Configuration;

/// <summary>
/// Strongly-typed binding for the AzureAd section in appsettings.json.
/// Used for any code that needs to read Entra configuration at runtime.
/// JWT validation is handled automatically by AddMicrosoftIdentityWebApi in Program.cs.
/// </summary>
public sealed class AzureAdOptions
{
    public string Instance { get; set; } = "https://login.microsoftonline.com/";
    public string TenantId { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
}
