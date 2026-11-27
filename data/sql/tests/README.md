# SQL Server smoke tests

Run these tests against a deployed development or disposable SQL Server database.
They are outside the SQL project and are not included in the DACPAC.

```powershell
sqlcmd -S . -d sqldb-dashboard-dev -E -b -i data/sql/tests/RequisitionCreate.sql
```

`RequisitionCreate.sql` checks multiple requests without legacy IDs, the existing
API procedure name, supplied legacy IDs, return values, reason/comment separation,
and initial status history. All test inserts are rolled back. SQL Server identity
counters may still advance. The database must contain the normal reference seeds.
