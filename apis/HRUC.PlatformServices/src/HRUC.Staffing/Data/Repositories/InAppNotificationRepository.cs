using Dapper;
using HRUC.Staffing.Models;
using Microsoft.Extensions.Logging;
using System.Data;

namespace HRUC.Staffing.Data.Repositories;

public sealed class InAppNotificationRepository : IInAppNotificationRepository
{
    private readonly IDbConnectionFactory _connectionFactory;
    private readonly ILogger<InAppNotificationRepository> _logger;

    public InAppNotificationRepository(IDbConnectionFactory connectionFactory, ILogger<InAppNotificationRepository> logger)
    {
        _connectionFactory = connectionFactory;
        _logger            = logger;
    }

    public async Task<long> CreateNotificationAsync(
        long      staffingRequestId,
        long?     staffingRequestApprovalId,
        string    notificationType,
        string    title,
        string    message,
        string?   actionUrl,
        DateTime? expiresUtc,
        CancellationToken ct = default)
    {
        await using var connection = _connectionFactory.CreateConnection();
        var p = new DynamicParameters();
        p.Add("@StaffingRequestId",         staffingRequestId);
        p.Add("@StaffingRequestApprovalId", staffingRequestApprovalId);
        p.Add("@NotificationType",          notificationType);
        p.Add("@Title",                     title);
        p.Add("@Message",                   message);
        p.Add("@ActionUrl",                 actionUrl);
        p.Add("@ExpiresUtc",                expiresUtc);
        return await connection.ExecuteScalarAsync<long>(
            new CommandDefinition("[app].[usp_Notification_Create]", p, commandType: CommandType.StoredProcedure, cancellationToken: ct));
    }

    public async Task<long> InsertUserNotificationAsync(long notificationId, int securityPrincipalId, CancellationToken ct = default)
    {
        await using var connection = _connectionFactory.CreateConnection();
        var p = new DynamicParameters();
        p.Add("@NotificationId",      notificationId);
        p.Add("@SecurityPrincipalId", securityPrincipalId);
        return await connection.ExecuteScalarAsync<long>(
            new CommandDefinition("[app].[usp_UserNotification_Insert]", p, commandType: CommandType.StoredProcedure, cancellationToken: ct));
    }

    public async Task<IEnumerable<NotificationRow>> GetByPrincipalAsync(int securityPrincipalId, bool unreadOnly, CancellationToken ct = default)
    {
        await using var connection = _connectionFactory.CreateConnection();
        var p = new DynamicParameters();
        p.Add("@SecurityPrincipalId", securityPrincipalId);
        p.Add("@UnreadOnly",          unreadOnly);
        return await connection.QueryAsync<NotificationRow>(
            new CommandDefinition("[app].[usp_UserNotification_GetByPrincipal]", p, commandType: CommandType.StoredProcedure, cancellationToken: ct));
    }

    public async Task<int> GetUnreadCountAsync(int securityPrincipalId, CancellationToken ct = default)
    {
        await using var connection = _connectionFactory.CreateConnection();
        var p = new DynamicParameters();
        p.Add("@SecurityPrincipalId", securityPrincipalId);
        return await connection.ExecuteScalarAsync<int>(
            new CommandDefinition("[app].[usp_UserNotification_GetUnreadCount]", p, commandType: CommandType.StoredProcedure, cancellationToken: ct));
    }

    public async Task<bool> MarkAsReadAsync(long userNotificationId, int securityPrincipalId, CancellationToken ct = default)
    {
        await using var connection = _connectionFactory.CreateConnection();
        var p = new DynamicParameters();
        p.Add("@UserNotificationId",  userNotificationId);
        p.Add("@SecurityPrincipalId", securityPrincipalId);
        var updated = await connection.ExecuteScalarAsync<int>(
            new CommandDefinition("[app].[usp_UserNotification_MarkAsRead]", p, commandType: CommandType.StoredProcedure, cancellationToken: ct));
        return updated > 0;
    }

    public async Task<int> MarkAllAsReadAsync(int securityPrincipalId, CancellationToken ct = default)
    {
        await using var connection = _connectionFactory.CreateConnection();
        var p = new DynamicParameters();
        p.Add("@SecurityPrincipalId", securityPrincipalId);
        return await connection.ExecuteScalarAsync<int>(
            new CommandDefinition("[app].[usp_UserNotification_MarkAllAsRead]", p, commandType: CommandType.StoredProcedure, cancellationToken: ct));
    }
}
