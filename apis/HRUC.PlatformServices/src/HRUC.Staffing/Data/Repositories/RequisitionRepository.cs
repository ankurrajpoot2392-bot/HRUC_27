using Dapper;
using HRUC.Staffing.Models;
using Microsoft.Extensions.Logging;
using System.Data;
namespace HRUC.Staffing.Data.Repositories;

/// <summary>
/// Calls [staffing].[usp_Requisition_GetByPrinciple] / [usp_GetAllStaffingRequests] with server-side
/// filtering and pagination. Both SPs return two result sets: paginated rows + total count.
/// </summary>
public sealed class RequisitionRepository : IRequisitionRepository
{
    private readonly IDbConnectionFactory _connectionFactory;
    private readonly ILogger<RequisitionRepository> _logger;

    public RequisitionRepository(IDbConnectionFactory connectionFactory, ILogger<RequisitionRepository> logger)
    {
        _connectionFactory = connectionFactory;
        _logger = logger;
    }

    public async Task<PagedResult<RequisitionRow>> GetByPrincipalPagedAsync(
        string principalName, RequisitionFilterParams filters, CancellationToken ct = default)
    {
        _logger.LogDebug(
            "GetByPrincipalPaged {PrincipalName} page={Page} pageSize={PageSize}.",
            principalName, filters.Page, filters.PageSize);

        await using var connection = _connectionFactory.CreateConnection();
        using var multi = await connection.QueryMultipleAsync(
            "[staffing].[usp_Requisition_GetByPrinciple]",
            new
            {
                PrincipalName    = principalName,
                DateFilter       = filters.DateFilter,
                StaffCategoryId  = filters.StaffCategoryId,
                Search           = string.IsNullOrWhiteSpace(filters.Search) ? null : filters.Search.Trim(),
                Page             = filters.Page,
                PageSize         = filters.PageSize,
            },
            commandType: CommandType.StoredProcedure);

        var items      = (await multi.ReadAsync<RequisitionRow>()).ToList();
        var totalCount = await multi.ReadFirstAsync<int>();
         ApplySubmittedDateFilter(ref items, filters);
        return new PagedResult<RequisitionRow> { Items = items, TotalCount = items.Count > 0 && (filters.SubmittedFrom != null || filters.SubmittedTo != null) ? items.Count : totalCount };
    }

    public async Task<StaffingRequestDetail?> GetByRequestIdAsync(int staffingRequestId, int requesterPrincipalId)
    {
        _logger.LogDebug("Fetching request detail for StaffingRequestId={StaffingRequestId} by PrincipalId={RequesterPrincipalId}.", staffingRequestId, requesterPrincipalId);
        await using var connection = _connectionFactory.CreateConnection();

        return await connection.QueryFirstOrDefaultAsync<StaffingRequestDetail>(
            "[staffing].[usp_Requisition_GetByRequestId]",
            new { StaffingRequestId = staffingRequestId, RequesterPrincipalId = requesterPrincipalId },
            commandType: CommandType.StoredProcedure);
    }

    public async Task<PagedResult<RequisitionRow>> GetAllPagedAsync(
        string? principalName, RequisitionFilterParams filters, CancellationToken ct = default)
    {
        _logger.LogDebug(
            "GetAllPaged principalName={PrincipalName} page={Page} pageSize={PageSize}.",
            principalName ?? "null", filters.Page, filters.PageSize);

        await using var connection = _connectionFactory.CreateConnection();
        using var multi = await connection.QueryMultipleAsync(
            "[staffing].[usp_GetAllStaffingRequests]",
            new
            {
                PrincipalName    = principalName,
                DateFilter       = filters.DateFilter,
                StaffCategoryId  = filters.StaffCategoryId,
                Search           = string.IsNullOrWhiteSpace(filters.Search) ? null : filters.Search.Trim(),
                Page             = filters.Page,
                PageSize         = filters.PageSize,
            },
            commandType: CommandType.StoredProcedure);

        var items      = (await multi.ReadAsync<RequisitionRow>()).ToList();
        var totalCount = await multi.ReadFirstAsync<int>();
        ApplySubmittedDateFilter(ref items, filters);
        return new PagedResult<RequisitionRow> { Items = items, TotalCount = items.Count > 0 && (filters.SubmittedFrom != null || filters.SubmittedTo != null) ? items.Count : totalCount };
    }
    public async Task<bool> MarkAsReadAsync(int staffingRequestId, int securityPrincipalId, CancellationToken ct = default)
        {
            _logger.LogInformation(
                "Marking staffing request {StaffingRequestId} as read for user {SecurityPrincipalId}.",
                staffingRequestId, securityPrincipalId);
            await using var connection = _connectionFactory.CreateConnection();
 
            var updatedCount = await connection.ExecuteAsync(
                new CommandDefinition(
                    "[staffing].[usp_Request_MarkAsRead]",
                    new
                    {
                        RequestId = staffingRequestId,
                        SecurityPrincipalId = securityPrincipalId
                    },
                    commandType: CommandType.StoredProcedure,
                    cancellationToken: ct));
 
            return updatedCount > 0;
        }
 
    public async Task<CreateRequisitionResult> CreateAsync(
        int requesterPrincipalId,
        CreateRequisitionPayload payload)
    {
        try
        {
            _logger.LogDebug(
                "Creating requisition for principal {PrincipalId}.",
                requesterPrincipalId);

            await using var connection = _connectionFactory.CreateConnection();

            var statusId = await connection.ExecuteScalarAsync<int>(
                "SELECT TOP 1 StatusId " +
                "FROM [staffing].[Status] " +
                "WHERE StatusName = 'Submitted'");

            var parameters = new DynamicParameters();

            parameters.Add("@StatusId", statusId);
            parameters.Add("@RequesterPrincipalId", requesterPrincipalId);
            parameters.Add("@PositionId", payload.PositionId);
            parameters.Add("@DepartmentId", payload.DepartmentId);
            parameters.Add("@ReasonId", payload.ReasonId);
            parameters.Add("@CostCentreId", payload.CostCentreId);
            parameters.Add("@EstablishmentNumberId", payload.EstablishmentNumberId);
            parameters.Add("@CandidateName", string.IsNullOrWhiteSpace(payload.ExistingAgencyMember) ? null : payload.ExistingAgencyMember);
            parameters.Add("@IsUrgent", payload.IsUrgent);
            parameters.Add("@OtherReason", payload.OtherReason);
            parameters.Add("@LegacyRequestId", null);
            parameters.Add(
                "@StaffCategoryId",
                payload.RequirementTypeId > 0
                    ? payload.RequirementTypeId
                    : (int?)null);
            parameters.Add("@RequestDate", null);
            parameters.Add("@EstablishmentNumber", payload.EstablishmentNumber);
            parameters.Add("@WeeklyHours",    payload.WeeklyHours);
            parameters.Add("@JobCount", payload.JobCount > 0 ? payload.JobCount : 1);
            parameters.Add("@JobTitle",    string.IsNullOrWhiteSpace(payload.JobTitle)   ? null : payload.JobTitle);
            parameters.Add("@AgencyName",  string.IsNullOrWhiteSpace(payload.AgencyName) ? null : payload.AgencyName);
            parameters.Add("@StartDate",   payload.StartDate);
            parameters.Add("@EndDate",     payload.EndDate);
            parameters.Add("@AuthorisedBy", string.IsNullOrWhiteSpace(payload.AuthorisedBy) ? null : payload.AuthorisedBy);
            parameters.Add("@Comments",    string.IsNullOrWhiteSpace(payload.Comments)     ? null : payload.Comments);
            parameters.Add("@SubmittedUtc", null);

            var row = await connection.QueryFirstOrDefaultAsync<CreateRequisitionResult>(
                "[staffing].[usp_Requisition_Create_AS_Dev]",
                parameters,
                commandType: CommandType.StoredProcedure);

            if (row == null) throw new InvalidOperationException("Stored procedure did not return a result row.");

            var requesterName = await connection.ExecuteScalarAsync<string?>(
                "SELECT DisplayName FROM [security].[SecurityPrincipal] WHERE SecurityPrincipalId = @Id",
                new { Id = requesterPrincipalId }) ?? string.Empty;

            return new CreateRequisitionResult
            {
                StaffingRequestId = row.StaffingRequestId,
                RequestNumber     = row.RequestNumber,
                RequesterName     = requesterName,
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "Error creating requisition for principal {PrincipalId}.",
                requesterPrincipalId);

            throw;
        }
    }

    public async Task<CreateRequisitionResult> ResubmitAsync(
        int staffingRequestId,
        int requesterPrincipalId,
        CreateRequisitionPayload payload)
    {
        try
        {
            _logger.LogDebug(
                "Resubmitting requisition {StaffingRequestId} for principal {PrincipalId}.",
                staffingRequestId, requesterPrincipalId);

            await using var connection = _connectionFactory.CreateConnection();

            var parameters = new DynamicParameters();
            parameters.Add("@StaffingRequestId",    staffingRequestId);
            parameters.Add("@RequesterPrincipalId", requesterPrincipalId);
            parameters.Add(
                "@StaffCategoryId",
                payload.RequirementTypeId > 0 ? payload.RequirementTypeId : (int?)null);
            parameters.Add("@PositionId",            payload.PositionId);
            parameters.Add("@DepartmentId",          payload.DepartmentId);
            parameters.Add("@ReasonId",              payload.ReasonId);
            parameters.Add("@CostCentreId",          payload.CostCentreId);
            parameters.Add("@EstablishmentNumberId", payload.EstablishmentNumberId);
            parameters.Add("@CandidateName",         string.IsNullOrWhiteSpace(payload.ExistingAgencyMember) ? null : payload.ExistingAgencyMember);
            parameters.Add("@EstablishmentNumber",   payload.EstablishmentNumber);
            parameters.Add("@WeeklyHours",           payload.WeeklyHours);
            parameters.Add("@JobCount",         payload.JobCount > 0 ? payload.JobCount : 1);
            parameters.Add("@StartDate",             payload.StartDate);
            parameters.Add("@EndDate",               payload.EndDate);
            parameters.Add("@IsUrgent",              payload.IsUrgent);
            parameters.Add("@OtherReason",           payload.OtherReason);
            parameters.Add("@JobTitle",              string.IsNullOrWhiteSpace(payload.JobTitle)    ? null : payload.JobTitle);
            parameters.Add("@AgencyName",            string.IsNullOrWhiteSpace(payload.AgencyName)  ? null : payload.AgencyName);
            parameters.Add("@AuthorisedBy",    string.IsNullOrWhiteSpace(payload.AuthorisedBy)   ? null : payload.AuthorisedBy);
            parameters.Add("@Comments",        string.IsNullOrWhiteSpace(payload.Comments)       ? null : payload.Comments);
            parameters.Add("@AttachmentPath", string.IsNullOrWhiteSpace(payload.AttachmentPath) ? null : payload.AttachmentPath);

            var row = await connection.QueryFirstOrDefaultAsync<CreateRequisitionResult>(
                "[staffing].[usp_Requisition_Resubmit]",
                parameters,
                commandType: CommandType.StoredProcedure);

            if (row == null) throw new InvalidOperationException("Stored procedure did not return a result row.");

            var requesterName = await connection.ExecuteScalarAsync<string?>(
                "SELECT DisplayName FROM [security].[SecurityPrincipal] WHERE SecurityPrincipalId = @Id",
                new { Id = requesterPrincipalId }) ?? string.Empty;

            return new CreateRequisitionResult
            {
                StaffingRequestId = row.StaffingRequestId,
                RequestNumber     = row.RequestNumber,
                RequesterName     = requesterName,
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "Error resubmitting requisition {StaffingRequestId} for principal {PrincipalId}.",
                staffingRequestId, requesterPrincipalId);

            throw;
        }
    }

        private static void ApplySubmittedDateFilter(ref List<RequisitionRow> items, RequisitionFilterParams filters)
    {
        if (!string.IsNullOrEmpty(filters.SubmittedFrom) && DateTime.TryParse(filters.SubmittedFrom, out var from))
            items = items.Where(r => r.SubmittedUtc.HasValue && r.SubmittedUtc.Value.Date >= from.Date).ToList();
        if (!string.IsNullOrEmpty(filters.SubmittedTo) && DateTime.TryParse(filters.SubmittedTo, out var to))
            items = items.Where(r => r.SubmittedUtc.HasValue && r.SubmittedUtc.Value.Date <= to.Date).ToList();
    }


    public async Task<FinanceDecisionResult> SubmitExtensionAsync(
        int staffingRequestId, int requesterPrincipalId, SubmitExtensionPayload payload, CancellationToken ct = default)
    {
        _logger.LogDebug("Submitting extension for request {StaffingRequestId} by principal {PrincipalId}.", staffingRequestId, requesterPrincipalId);
        await using var connection = _connectionFactory.CreateConnection();

        return await connection.QuerySingleAsync<FinanceDecisionResult>(
            "[staffing].[usp_Requisition_SubmitExtension]",
            new
            {
                StaffingRequestId    = staffingRequestId,
                RequesterPrincipalId = requesterPrincipalId,
                ExtensionFromDate    = payload.ExtensionFromDate?.ToDateTime(TimeOnly.MinValue),
                ExtensionToDate      = payload.ExtensionToDate?.ToDateTime(TimeOnly.MinValue),
            },
            commandType: System.Data.CommandType.StoredProcedure);
    }

}
