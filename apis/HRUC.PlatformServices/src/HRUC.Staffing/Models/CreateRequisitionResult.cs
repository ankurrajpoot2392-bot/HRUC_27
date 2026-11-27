namespace HRUC.Staffing.Models;

public sealed class CreateRequisitionResult
{
    public int StaffingRequestId { get; init; }
    public string RequestNumber { get; init; } = string.Empty;
    public string RequesterName { get; init; } = string.Empty;
}
