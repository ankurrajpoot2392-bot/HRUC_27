using HRUC.Staffing.Data.Repositories;
using HRUC.Staffing.Models;
using Microsoft.Extensions.Logging;

namespace HRUC.Staffing.Services;

public sealed class UserDetailService : IUserDetailService
{
    private readonly IUserDetailRepository _repository;
    private readonly ILogger<UserDetailService> _logger;

    public UserDetailService(IUserDetailRepository repository, ILogger<UserDetailService> logger)
    {
        _repository = repository;
        _logger = logger;
    }

    public Task<int?> GetActiveUserIdAsync(Guid objectId, string? email, CancellationToken ct = default) =>
        _repository.GetActiveUserIdAsync(objectId, email, ct);

    public async Task<IEnumerable<UserDetail>> GetByEmailAsync(string email)
    {
        if (string.IsNullOrWhiteSpace(email))
            throw new ArgumentException("Email is required.", nameof(email));

        return await _repository.GetByEmailAsync(email);
    }

    public async Task<List<UserDetail>> GetApproversAsync()
    {
        return await _repository.GetApproverEmailAsync();
    }
}
