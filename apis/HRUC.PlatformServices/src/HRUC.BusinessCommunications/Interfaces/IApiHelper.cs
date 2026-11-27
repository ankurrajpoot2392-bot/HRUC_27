
using System.Net;

namespace HRUC.BusinessCommunications.Interfaces;

public interface IApiHelper
{
    Task<ApiPostResult> PostJsonAsync<T>(
        string url,
        T payload,
        CancellationToken cancellationToken = default);
}

public sealed record ApiPostResult(
    HttpStatusCode StatusCode,
    string? ResponseBody);
