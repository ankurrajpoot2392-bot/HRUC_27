using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace HRUC.Staffing.Data;

/// <summary>
/// Reads SqlConnectionString from configuration.
///
/// Local development:  set SqlConnectionString in local.settings.json Values.
/// Azure production:   set SqlConnectionString in Function App Application Settings,
///                     or use a Key Vault reference:
///                     @Microsoft.KeyVault(VaultName=myVault;SecretName=SqlConnectionString)
///
/// Managed Identity (recommended):
///   Connection string: "Server=tcp:yourserver.database.windows.net,1433;
///                       Authentication=Active Directory Managed Identity;
///                       Database=YourDatabase;"
///   No password in the connection string — Entra ID token is obtained at runtime.
///   The Function App's system-assigned managed identity must be added to the
///   Azure SQL Database as a contained user with appropriate permissions.
/// </summary>
public sealed class DbConnectionFactory : IDbConnectionFactory
{
    private readonly string _connectionString;

    public DbConnectionFactory(IConfiguration configuration)
    {
        _connectionString = configuration["SqlConnectionString"]
            ?? throw new InvalidOperationException(
                "SqlConnectionString is not configured. " +
                "Set it in local.settings.json (local) or Application Settings (Azure).");
    }

    public SqlConnection CreateConnection() => new(_connectionString);
}
