using System.Net;
using HRUC.LoggingAndAudit.Models;

namespace HRUC.LoggingAndAudit.Exceptions;

public sealed class PlatformException : Exception
{

    /*
        A sample:



        throw new PlatformException(
            new PlatformEvent
            {
                EventType = EventType.StaffingRequestApprovalFailed,
                EventCategory = EventCategory.Business,
                Severity = Severity.Warning,

                Component = "StaffingApprovalService",
                OperationName = "ApproveStaffingRequest",

                SubjectType = "StaffingRequest",
                SubjectId = staffingRequestId.ToString(),

                Outcome = "Rejected",

                Message =
                    "Staffing request cannot be approved " +
                    "because it has already been rejected.",

                IsAudit = false
            },
            HttpStatusCode.Conflict);
        


    */

    public PlatformEvent PlatformEvent { get; }

    public HttpStatusCode StatusCode { get; }

    public PlatformException(
        PlatformEvent platformEvent,
        HttpStatusCode statusCode =
            HttpStatusCode.InternalServerError,
        Exception? innerException = null)
        : base(
            platformEvent?.Message
                ?? throw new ArgumentNullException(
                    nameof(platformEvent)),
            innerException)
    {
        PlatformEvent = platformEvent;
        StatusCode = statusCode;
    }
}