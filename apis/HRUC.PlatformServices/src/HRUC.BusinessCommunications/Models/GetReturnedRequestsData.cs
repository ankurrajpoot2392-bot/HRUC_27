using System.ComponentModel.DataAnnotations;

namespace HRUC.BusinessCommunications.Models;
public record GetReturnedRequestsData
{
    public string StaffingRequestId { get; init; } = string.Empty;
    public string CreatedDate { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
    public string PrincipalName { get; init; } = string.Empty;
    public string StatusName { get; init; } = string.Empty;
    public string ChangedDate { get; init; } = string.Empty;
}