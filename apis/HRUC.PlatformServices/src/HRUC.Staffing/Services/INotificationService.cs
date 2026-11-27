using HRUC.Staffing.Models;

namespace HRUC.Staffing.Services;

public sealed record RequisitionSubmittedEvent
{
    public required long RequestId { get; init; }
    public required string RequestNumber { get; init; }
    public required string RequesterEmail { get; init; }
    public required string RequesterName { get; init; }
    public required string DepartmentName { get; init; }
    public string College { get; init; } = string.Empty;
}

public sealed record RequisitionDecisionEvent
{
    public required long   RequestId      { get; init; }
    public required string RequestNumber  { get; init; }
    public required string RequesterEmail { get; init; }
    public required string RequesterName  { get; init; }
    public required string DecisionCode   { get; init; }
    public string?   DecisionReason   { get; init; }
    public DateOnly? ApprovedFromDate { get; init; }
    public DateOnly? ApprovedToDate   { get; init; }
    public string College { get; init; } = string.Empty;
    public string? HRUCCode       { get; init; }
    public string? HRUCCodes      { get; init; }
    public NotificationAttachment[] Attachments { get; init; } = [];
}

public interface INotificationService
{
    Task SendSubmissionNotificationAsync(RequisitionSubmittedEvent evt, List<UserDetail> approvers, string requestors, CancellationToken ct = default);
    Task SendDecisionNotificationAsync(RequisitionDecisionEvent evt, CancellationToken ct = default);
}
