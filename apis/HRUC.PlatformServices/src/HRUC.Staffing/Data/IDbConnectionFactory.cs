using Microsoft.Data.SqlClient;

namespace HRUC.Staffing.Data;

/// <summary>
/// Creates SqlConnection instances from the configured connection string.
/// Use `await using` on the returned connection — never hold it open across calls.
/// Connection pooling is managed automatically by Microsoft.Data.SqlClient.
/// </summary>
public interface IDbConnectionFactory
{
    SqlConnection CreateConnection();
}
