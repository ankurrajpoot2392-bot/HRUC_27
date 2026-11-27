using HRUC.Staffing.Data.Repositories;
using HRUC.Staffing.Models;
using Microsoft.Extensions.Logging;
 
namespace HRUC.Staffing.Services;
 
public sealed class StaffingRequestService : IStaffingRequestService
{
    private readonly IStaffingRequestRepository _repository;
    private readonly ILogger<StaffingRequestService> _logger;
 
    public StaffingRequestService(
        IStaffingRequestRepository repository,
        ILogger<StaffingRequestService> logger)
    {
        _repository = repository;
        _logger     = logger;
    }
 
    public async Task<IEnumerable<StaffingRequest>> GetAllAsync(string userEmail, string userRole)
    {
        if (IsAdminOrFinance(userRole))
            return await _repository.GetAllAsync();
 
        return await _repository.GetAllAsync(requesterIdFilter: userEmail);
    }
 
    public async Task<StaffingRequest?> GetByIdAsync(int id, string userEmail, string userRole)
    {
        var request = await _repository.GetByIdAsync(id);
        if (request is null) return null;
 
        if (IsAdminOrFinance(userRole)) return request;
 
        // Requesters can only view their own requests.
        return string.Equals(request.RequesterId, userEmail, StringComparison.OrdinalIgnoreCase)
            ? request
            : null;
    }
 
    private static readonly HashSet<string> _viewAllRoleCodes = new(StringComparer.OrdinalIgnoreCase)
    {
        "ADMINISTRATOR",
        "STAFFING_FINANCE_BUSINESS_PARTNER",
        "POD_REQUESTER",
        "POD_VIEWER",
        // Legacy Entra-derived fallback (no DB roles assigned)
        "FinanceApprover",
    };
 
    private static bool IsAdminOrFinance(string userRole) =>
        userRole.Split(',').Any(r => _viewAllRoleCodes.Contains(r.Trim()));
}
 
 