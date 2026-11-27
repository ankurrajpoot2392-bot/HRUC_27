using HRUC.Staffing.Models;

namespace HRUC.Staffing.Services;

public interface IRequisitionService
{
    Task<PagedResult<RequisitionRow>> GetByPrincipalPagedAsync(string principalName, RequisitionFilterParams filters, CancellationToken ct = default);
    Task<PagedResult<RequisitionRow>> GetAllPagedAsync(string? principalName, RequisitionFilterParams filters, CancellationToken ct = default);
    Task<StaffingRequestDetail?> GetByIdAsync(int staffingRequestId, int requesterPrincipalId);
    Task<CreateRequisitionResult> CreateAsync(int requesterPrincipalId, CreateRequisitionPayload payload);
    Task<CreateRequisitionResult> ResubmitAsync(int staffingRequestId, int requesterPrincipalId, CreateRequisitionPayload payload);
    Task<bool> MarkAsReadAsync(int staffingRequestId, int securityPrincipalId, CancellationToken ct = default);
    Task<FinanceDecisionResult> SubmitExtensionAsync(int staffingRequestId, int requesterPrincipalId, SubmitExtensionPayload payload, CancellationToken ct = default);
}
