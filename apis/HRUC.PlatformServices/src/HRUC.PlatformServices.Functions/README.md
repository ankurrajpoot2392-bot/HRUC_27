# HRUC Platform Services Functions

The only executable Functions project in this solution. It hosts the logging and
staffing HTTP handlers and references `HRUC.LoggingAndAudit` and `HRUC.Staffing`.

Run and publish this project to serve all eight endpoints from one Function App.
See the [solution guide](../../README.md) for commands and configuration.

# HRUC Centralised Logging Framework — Developer Integration Guide

## 1. Overview

The HRUC platform provides a reusable centralised logging and exception-handling framework for Azure Functions APIs.

The framework is responsible for:

- Automatically capturing unhandled technical exceptions.
- Classifying exceptions into standard `EventType`, `EventCategory` and `Severity` values.
- Recording structured events in Azure Log Analytics (`DashboardEvents_CL`).
- Sending exception telemetry to Application Insights.
- Persisting explicitly designated audit events in the SQL audit database.

Developers must follow three logging conventions described below.

## 2. Quick decision guide

| Scenario | What the developer should do | Logging behaviour |
|---|---|---|
| Unexpected SQL exception | Let exception propagate | Automatic |
| External API failure | Let exception propagate | Automatic |
| Unexpected technical failure | Let exception propagate | Automatic |
| Expected business rule violation | Throw `PlatformException` | Automatic |
| Successful staffing submission | Call `IPlatformEventWriter` | Explicit audit |
| Successful staffing approval | Call `IPlatformEventWriter` | Explicit audit |
| Successful operational milestone | Call `IPlatformEventWriter` | Explicit operational/business event |
| Exception intentionally handled | Log only if the outcome is significant | Explicit |

---

## 3. Rule 1 — Do not swallow exceptions

The centralised middleware automatically intercepts unhandled exceptions and classifies them through `ExceptionClassifier`.

### Incorrect implementation

```csharp
public async Task<bool> SaveRequestAsync(
    StaffingRequest request)
{
    try
    {
        await _repository.SaveAsync(request);
        return true;
    }
    catch (Exception ex)
    {
        _logger.LogError(ex, "Failed to save request");
        return false;
    }
}
```

**Problem:** The exception has been swallowed. The middleware cannot detect it, and the expected structured failure event may never reach `DashboardEvents_CL`.

### Correct implementation

```csharp
public async Task SaveRequestAsync(
    StaffingRequest request)
{
    await _repository.SaveAsync(request);
}
```

If the repository throws an exception, it propagates to middleware.

For example, a database exception is classified as:

| Property | Value |
|---|---|
| EventType | `SystemEvent` |
| EventCategory | `Db_Error` |
| Severity | `Error` |
| IsAudit | `false` |

The middleware writes a structured event through `IPlatformEventWriter` and logs the exception through `ILogger` for Application Insights.

### When a try/catch is necessary

Use a `catch` block when cleanup, compensation or other meaningful handling is required.

```csharp
try
{
    await _repository.SaveAsync(request);
}
catch (Exception)
{
    await CleanupTemporaryResourcesAsync();
    throw;
}
```

Always use `throw;` rather than `throw ex;` when rethrowing the original exception.

**Important:** Do not use exception handling as a replacement for normal validation or expected control flow. If an exception is fully handled, the developer is responsible for recording any significant outcome that should be observable.

---

## 4. Rule 2 — Use PlatformException for business-specific failures

When a developer knows why an operation is invalid, use the existing `PlatformException` class.

This allows business-specific errors to carry their own classification and context.

### Example: Approving an already rejected request

```csharp
using System.Net;
using HRUC.LoggingAndAudit.Exceptions;
using HRUC.LoggingAndAudit.Models;

public async Task ApproveRequestAsync(
    int requestId,
    CancellationToken cancellationToken)
{
    var request = await _repository.GetByIdAsync(
        requestId,
        cancellationToken);

    if (request is null)
    {
        throw new PlatformException(
            new PlatformEvent
            {
                EventType = EventType.BusinessEvent,
                EventCategory = EventCategory.Validation_Error,
                Severity = Severity.Warning,

                Component = "StaffingApprovalService",
                OperationName = "ApproveStaffingRequest",

                SubjectType = "StaffingRequest",
                SubjectId = requestId.ToString(),

                Outcome = "Rejected",
                Message = "Staffing request was not found.",

                IsAudit = false
            },
            HttpStatusCode.NotFound);
    }

    if (request.Status == "Rejected")
    {
        throw new PlatformException(
            new PlatformEvent
            {
                EventType = EventType.BusinessEvent,
                EventCategory = EventCategory.Validation_Error,
                Severity = Severity.Warning,

                Component = "StaffingApprovalService",
                OperationName = "ApproveStaffingRequest",

                SubjectType = "StaffingRequest",
                SubjectId = requestId.ToString(),

                Outcome = "Rejected",

                Message =
                    "This staffing request has already been rejected.",

                IsAudit = false
            },
            HttpStatusCode.Conflict);
    }

    // Continue approval processing.
}
```

### What happens automatically?

When `PlatformException` is thrown:

1. `CentralisedExceptionHandling` catches it.
2. The middleware extracts the existing `PlatformEvent`.
3. Application, service, operation and correlation information are enriched where missing.
4. The event is sent to `IPlatformEventWriter`.
5. The exception is recorded using `ILogger`.
6. The original exception is rethrown.

The existing `PlatformEvent` classification is preserved.

### When to use PlatformException

Use it for known failures such as:

- Staffing request cannot be approved because of its current status.
- Required business information is missing.
- A request violates a defined workflow rule.
- A user attempts an operation that is not permitted by business policy.

For security-related failures, use `EventType.SecurityEvent` and `EventCategory.Permission_Denied` where appropriate.

**Note:** The `HttpStatusCode` supplied to `PlatformException` is event metadata. The current middleware logs and rethrows the exception; it does not itself guarantee that the HTTP endpoint returns that status code. HTTP response mapping must be handled separately.

---

## 5. Rule 3 — Explicitly log successful business and audit events

Middleware can determine whether a Function completed or threw an exception. It cannot reliably determine whether a meaningful business operation occurred.

Therefore, developers must explicitly record important successful actions.

Examples include:

- Staffing request submitted.
- Staffing request approved.
- Staffing request rejected as a business decision.
- Approval permissions changed.
- Staffing request cancelled.
- Notification successfully sent.

### Example: Successful staffing request approval

Inject the shared `IPlatformEventWriter` into the service.

```csharp
using HRUC.LoggingAndAudit.Interfaces;
using HRUC.LoggingAndAudit.Models;

public sealed class StaffingApprovalService
{
    private readonly IPlatformEventWriter _eventWriter;
    private readonly IStaffingRepository _repository;

    public StaffingApprovalService(
        IPlatformEventWriter eventWriter,
        IStaffingRepository repository)
    {
        _eventWriter = eventWriter;
        _repository = repository;
    }

    public async Task ApproveAsync(
        int requestId,
        string approverId,
        CancellationToken cancellationToken)
    {
        // Step 1: Complete the business operation.
        await _repository.ApproveAsync(
            requestId,
            approverId,
            cancellationToken);

        // Step 2: Build the business audit event.
        var platformEvent = new PlatformEvent
        {
            EventType = EventType.AuditEvent,
            EventCategory = EventCategory.Approved,
            Severity = Severity.Information,

            ApplicationName = "TemporaryStaffing",
            ServiceName = "StaffingApi",
            Component = "StaffingApprovalService",
            OperationName = "ApproveStaffingRequest",

            ActorId = approverId,

            SubjectType = "StaffingRequest",
            SubjectId = requestId.ToString(),

            Outcome = "Succeeded",
            Message = "Staffing request approved successfully.",

            IsAudit = true,

            Properties = new Dictionary<string, object>
            {
                ["RequestId"] = requestId,
                ["Action"] = "Approved"
            }
        };

        // Step 3: Publish the event.
        await _eventWriter.WriteAsync(
            platformEvent,
            cancellationToken);
    }
}
```

This demonstrates the existing event-writer API. The repository operation represents application-specific code.

### Where does the event go?

The existing `PlatformEventWriter` controls destination routing.

| IsAudit | Log Analytics | SQL audit database |
|---|---|---|
| `false` | Yes | No |
| `true` | Yes | Yes |

For `IsAudit = true`, the framework maps `PlatformEvent` into an `AuditEvent` and attempts both destinations.

The destinations are independent; they are not part of a single database transaction.

### Example: Successful submission

```csharp
await _eventWriter.WriteAsync(
    new PlatformEvent
    {
        EventType = EventType.AuditEvent,
        EventCategory = EventCategory.Submitted,
        Severity = Severity.Information,

        Component = "StaffingRequestService",
        OperationName = "SubmitStaffingRequest",

        ActorId = requesterId,
        SubjectType = "StaffingRequest",
        SubjectId = requestId.ToString(),

        Outcome = "Succeeded",
        Message = "Staffing request submitted successfully.",

        IsAudit = true
    },
    cancellationToken);
```

### Example: Non-audit business event

Some events should be observable without requiring an additional SQL audit record.

For example:

```csharp
await _eventWriter.WriteAsync(
    new PlatformEvent
    {
        EventType = EventType.BusinessEvent,
        EventCategory = EventCategory.Success,
        Severity = Severity.Information,

        Component = "NotificationService",
        OperationName = "PrepareNotification",

        SubjectType = "StaffingRequest",
        SubjectId = requestId.ToString(),

        Outcome = "Succeeded",
        Message = "Staffing notification prepared successfully.",

        IsAudit = false
    },
    cancellationToken);
```

This event goes to Log Analytics only.

### Mandatory audit reliability

The examples above use the existing HRUC logging framework.

However, a business transaction and the subsequent audit write are not atomic.

For mandatory audit events, such as staffing approvals and rejections, the production implementation should persist the business state change and the authoritative audit record in the same SQL transaction, or use a transactional outbox.

The event can subsequently be forwarded to Log Analytics for monitoring and operational reporting.

Do not assume that a successful business database update guarantees successful logging to both destinations.

---

## 6. Developer checklist

Before completing an API feature, confirm:

- [ ] Unhandled exceptions are allowed to reach centralised middleware.
- [ ] Expected business failures use `PlatformException` where appropriate.
- [ ] Important business successes are logged explicitly.
- [ ] Audit events have `IsAudit = true` and the required audit metadata.
- [ ] `ActorId`, `SubjectType`, `SubjectId` and `OperationName` are supplied where relevant.
- [ ] Event categories use the approved shared enums.
- [ ] No secrets, tokens or sensitive request bodies are included in logging.
- [ ] Correlation identifiers are preserved wherever available.
- [ ] Logging is tested in DEV against `DashboardEvents_CL`.
- [ ] Mandatory audit persistence requirements are satisfied.

## 7. Summary

| Rule | Developer action | Framework responsibility |
|---|---|---|
| 1. Technical exceptions | Let unexpected exceptions propagate | Classify, enrich and log automatically |
| 2. Business failures | Throw `PlatformException` with metadata | Preserve classification and log automatically |
| 3. Successful business actions | Publish a `PlatformEvent` explicitly | Route to LAW and, if `IsAudit`, SQL audit |

The goal is to keep logging consistent across HRUC APIs while minimising repetitive code.

**Developers own business meaning. The shared logging framework owns exception interception, classification, enrichment and destination routing.**
