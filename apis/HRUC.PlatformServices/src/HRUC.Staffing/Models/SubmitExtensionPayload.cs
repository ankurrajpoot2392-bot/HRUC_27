namespace HRUC.Staffing.Models;

/// <summary>
/// Body received from the Requester when submitting an extension request against
/// an already-Approved staffing request.
/// Both dates are required and ToDate must not precede FromDate.
/// </summary>
public sealed class SubmitExtensionPayload
{
    public DateOnly? ExtensionFromDate { get; set; }
    public DateOnly? ExtensionToDate   { get; set; }
}
