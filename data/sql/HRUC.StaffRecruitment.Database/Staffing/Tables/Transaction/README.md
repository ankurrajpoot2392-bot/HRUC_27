# Transaction Tables

Business transactions for the staffing workflow.

- `StaffingRequest` is the main request record.
- `StaffingRequestApproval` stores stage-by-stage human review/decision records.
- `StaffingRequestStatusHistory` stores status transitions for traceability.

The current status is also stored on `StaffingRequest` for efficient querying.
