namespace HRUC.Staffing.Models;

/// <summary>
/// Body received from the Finance Reviewer when recording a decision on a staffing request.
/// DecisionCode must be one of: APPROVE | RETURN | REJECT | OUT_OF_BUDGET.
/// </summary>
public sealed class FinanceDecisionPayload
{
    public string DecisionCode { get; set; } = string.Empty;

    /// <summary>Internal Finance review note — saved but NOT visible to the Requester.</summary>
    public string? FinanceNote { get; set; }

    /// <summary>Reason supplied for RETURN or REJECT decisions — visible to the Requester.</summary>
    public string? DecisionReason { get; set; }

    /// <summary>Required when DecisionCode == APPROVE.</summary>
    public DateOnly? ApprovedFromDate { get; set; }

    /// <summary>Required when DecisionCode == APPROVE. Must not be earlier than ApprovedFromDate.</summary>
    public DateOnly? ApprovedToDate { get; set; }
}
