
using System.ComponentModel.DataAnnotations;
using System.Data.Common;
using System.Security;
using HRUC.LoggingAndAudit.Exceptions;
using HRUC.LoggingAndAudit.Models;

namespace HRUC.LoggingAndAudit.Services;

public static class ExceptionClassifier
{
    public static (
        EventType EventType,
        EventCategory EventCategory,
        Severity Severity
    ) Classify(Exception exception)
    {
        ArgumentNullException.ThrowIfNull(exception);

        // Explicitly classified platform exceptions take precedence.
        if (exception is PlatformException platformException)
        {
            var evt = platformException.PlatformEvent;

            return (
                evt.EventType,
                evt.EventCategory,
                evt.Severity
            );
        }

        // Known exception types take priority, including
        // exceptions wrapped by other exceptions.
        for (Exception? current = exception;
             current is not null;
             current = current.InnerException)
        {
            switch (current)
            {
                case UnauthorizedAccessException:
                case SecurityException:
                    return (
                        EventType.SecurityEvent,
                        EventCategory.Permission_Denied,
                        Severity.Warning
                    );

                case ValidationException:
                    return (
                        EventType.BusinessEvent,
                        EventCategory.Validation_Error,
                        Severity.Warning
                    );

                case DbException:
                    return (
                        EventType.SystemEvent,
                        EventCategory.Db_Error,
                        Severity.Error
                    );

                case HttpRequestException:
                    return (
                        EventType.SystemEvent,
                        EventCategory.API_Error,
                        Severity.Error
                    );

                case TimeoutException:
                    return (
                        EventType.SystemEvent,
                        EventCategory.Process_Timeout,
                        Severity.Error
                    );

                case OperationCanceledException:
                    return (
                        EventType.SystemEvent,
                        EventCategory.Process_interrupted,
                        Severity.Warning
                    );
            }
        }

        // Unexpected technical exception.
        return (
            EventType.SystemEvent,
            EventCategory.Technical_Error,
            Severity.Error
        );
    }
}
