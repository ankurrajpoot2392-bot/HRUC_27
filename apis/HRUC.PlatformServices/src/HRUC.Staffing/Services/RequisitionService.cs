using HRUC.Staffing.Data.Repositories;
using HRUC.Staffing.Models;
using System.Numerics;

namespace HRUC.Staffing.Services;

public sealed class RequisitionService : IRequisitionService
{
    private readonly IRequisitionRepository _repository;

    public RequisitionService(IRequisitionRepository repository)
    {
        _repository = repository;
    }

    public Task<PagedResult<RequisitionRow>> GetByPrincipalPagedAsync(
        string principalName, RequisitionFilterParams filters, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(principalName))
            throw new ArgumentException("Principal name is required.", nameof(principalName));

        return _repository.GetByPrincipalPagedAsync(principalName, filters, ct);
    }

    public Task<PagedResult<RequisitionRow>> GetAllPagedAsync(
        string? principalName, RequisitionFilterParams filters, CancellationToken ct = default)
        => _repository.GetAllPagedAsync(principalName, filters, ct);

    public Task<StaffingRequestDetail?> GetByIdAsync(int staffingRequestId, int requesterPrincipalId)
        => _repository.GetByRequestIdAsync(staffingRequestId, requesterPrincipalId);

    public Task<CreateRequisitionResult> CreateAsync(int requesterPrincipalId, CreateRequisitionPayload payload)
    {
        if (requesterPrincipalId <= 0)
            throw new ArgumentException("A valid requester principal ID is required.", nameof(requesterPrincipalId));

        if (payload.DepartmentId <= 0 || payload.ReasonId <= 0 ||
            payload.CostCentreId <= 0 || payload.PositionId <= 0)
            throw new ArgumentException("All required fields are required.");

        if (string.IsNullOrWhiteSpace(payload.EstablishmentNumber))
            throw new ArgumentException("Establishment number is required.");

        if (string.IsNullOrWhiteSpace(payload.JobTitle))
            throw new ArgumentException("Job title of the required agency postholder is required.");

        if (!payload.WeeklyHours.HasValue || payload.WeeklyHours.Value <= 0)
            throw new ArgumentException("Required hours per week is required.");

        if (payload.JobCount < 1 || payload.JobCount > 300)
            throw new ArgumentException("Staff quantity must be between 1 and 300.");

        if (string.IsNullOrWhiteSpace(payload.AgencyName))
            throw new ArgumentException("Agency name is required.");

        // if (string.IsNullOrWhiteSpace(payload.ExistingAgencyMember))
        //     throw new ArgumentException("Candidate name is required.");

        // if (string.IsNullOrWhiteSpace(payload.BusinessJustification))
        //     throw new ArgumentException("Business justification is required.");

        if (!payload.StartDate.HasValue)
            throw new ArgumentException("Agency required from date is required.");

        if (!payload.EndDate.HasValue)
            throw new ArgumentException("Agency required to date is required.");

        if (payload.EndDate.Value < payload.StartDate.Value)
            throw new ArgumentException("Agency required to date must be on or after the from date.");

        if (string.IsNullOrWhiteSpace(payload.AuthorisedBy))
            throw new ArgumentException("Authorised by Head of School/Service is required.");

        return _repository.CreateAsync(requesterPrincipalId, payload);
    }

    public Task<CreateRequisitionResult> ResubmitAsync(int staffingRequestId, int requesterPrincipalId, CreateRequisitionPayload payload)
    {
        if (staffingRequestId <= 0)
            throw new ArgumentException("A valid staffing request ID is required.", nameof(staffingRequestId));

        if (requesterPrincipalId <= 0)
            throw new ArgumentException("A valid requester principal ID is required.", nameof(requesterPrincipalId));

        if (payload.DepartmentId <= 0 || payload.ReasonId <= 0 ||
            payload.CostCentreId <= 0 || payload.PositionId <= 0)
            throw new ArgumentException("All required fields are required.");

        if (string.IsNullOrWhiteSpace(payload.EstablishmentNumber))
            throw new ArgumentException("Establishment number is required.");

        if (string.IsNullOrWhiteSpace(payload.JobTitle))
            throw new ArgumentException("Job title of the required agency postholder is required.");

        if (!payload.WeeklyHours.HasValue || payload.WeeklyHours.Value <= 0)
            throw new ArgumentException("Required hours per week is required.");

        if (payload.JobCount < 1 || payload.JobCount > 300)
            throw new ArgumentException("Staff quantity must be between 1 and 300.");

        if (string.IsNullOrWhiteSpace(payload.AgencyName))
            throw new ArgumentException("Agency name is required.");

        // if (string.IsNullOrWhiteSpace(payload.ExistingAgencyMember))
        //     throw new ArgumentException("Candidate name is required.");

        if (!payload.StartDate.HasValue)
            throw new ArgumentException("Agency required from date is required.");

        if (!payload.EndDate.HasValue)
            throw new ArgumentException("Agency required to date is required.");

        if (payload.EndDate.Value < payload.StartDate.Value)
            throw new ArgumentException("Agency required to date must be on or after the from date.");

        if (string.IsNullOrWhiteSpace(payload.AuthorisedBy))
            throw new ArgumentException("Authorised by Head of School/Service is required.");

        return _repository.ResubmitAsync(staffingRequestId, requesterPrincipalId, payload);
    }
    public async Task<FinanceDecisionResult> SubmitExtensionAsync(
        int staffingRequestId, int requesterPrincipalId, SubmitExtensionPayload payload, CancellationToken ct = default)
    {
        if (staffingRequestId <= 0)
            throw new ArgumentException("A valid staffing request ID is required.", nameof(staffingRequestId));
        if (requesterPrincipalId <= 0)
            throw new ArgumentException("A valid requester principal ID is required.", nameof(requesterPrincipalId));
        if (payload.ExtensionFromDate is null)
            throw new ArgumentException("Extension From Date is required.");
        if (payload.ExtensionToDate is null)
            throw new ArgumentException("Extension To Date is required.");
        if (payload.ExtensionToDate < payload.ExtensionFromDate)
            throw new ArgumentException("Extension To Date must not be earlier than Extension From Date.");

        return await _repository.SubmitExtensionAsync(staffingRequestId, requesterPrincipalId, payload, ct);
    }

     public async Task<bool> MarkAsReadAsync(int staffingRequestId,int securityPrincipalId,CancellationToken ct = default)
    {
        if (staffingRequestId <= 0)
            throw new ArgumentException("A valid user request ID is required.", nameof(staffingRequestId));
 
        if (securityPrincipalId <= 0)
            throw new ArgumentException("A valid security principal ID is required.", nameof(securityPrincipalId));
 
        return await _repository.MarkAsReadAsync(staffingRequestId, securityPrincipalId, ct);
    }
 
}
