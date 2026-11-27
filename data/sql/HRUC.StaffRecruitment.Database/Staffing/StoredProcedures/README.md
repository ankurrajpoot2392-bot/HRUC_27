# Staffing stored procedures

`usp_Requisition_Create.sql` is the request-creation implementation. It is compiled
into the DACPAC as a schema object, not included by the post-deployment script.

- Uses the caller's legacy ID; new requests can leave it null. The request table's
  filtered unique index enforces uniqueness only for non-null legacy IDs.
- Generates `TSR-` request numbers from the new identity and returns both
  `StaffingRequestId` and `RequestNumber`.
- Stores `OtherReason` and `Comments` separately, supplies the current UTC time when
  `SubmittedUtc` is omitted, and defaults a missing agency to `Reed`.
- Creates the request, request number, and initial status history in a transaction.
  Calls within an existing transaction use a savepoint; an uncommittable outer
  transaction remains the caller's responsibility to roll back.
- Keeps complete comments on the request; status history stores the first 1000 characters.

`usp_Requisition_Create_AS_Dev.sql` delegates to that implementation while preserving
the procedure name and parameters currently used by the API. It rejects establishment
numbers exceeding the destination column's 50-character capacity.

The rollback-only SQL Server smoke test is in `data/sql/tests/RequisitionCreate.sql`.
