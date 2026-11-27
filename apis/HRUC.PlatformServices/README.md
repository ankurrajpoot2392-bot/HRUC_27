# HRUC Platform Services

This solution builds one Azure Functions application containing the platform logging
endpoint and the staffing API. Publish `HRUC.PlatformServices.Functions`; its project
references include both business libraries in the deployment.

```text
HRUC.PlatformServices.slnx
src/
  HRUC.PlatformServices.Functions/  # The executable host, HTTP handlers and configuration
    Functions/
      WritePlatformEventFunction.cs
      Staffing/
        Lookup/
        Requisition/
        StaffingRequest/
        User/
    Extensions/                    # HTTP response helpers
    Middleware/                    # Existing JWT middleware (not enabled)
  HRUC.LoggingAndAudit/             # Log Analytics contracts and ingestion services
  HRUC.Staffing/                    # Staffing models, repositories and application services
tests/
  HRUC.PlatformServices.Tests/      # Endpoint discovery and service registration regression checks
```

`HRUC.Staffing` is a class library, like `HRUC.LoggingAndAudit`. It has no Functions
runtime, `Program.cs` or deployment configuration. Its `AddStaffingServices()` method
registers its repositories, application services and named HTTP clients with the host.
All three source projects target .NET 10.

## Local development

Install the .NET 10 SDK and Azure Functions Core Tools v4. Use the existing ignored
`src/HRUC.PlatformServices.Functions/local.settings.json` for local environment values.
Start Azurite when `AzureWebJobsStorage` uses development storage.

From this directory:

```powershell
dotnet build HRUC.PlatformServices.slnx
dotnet test HRUC.PlatformServices.slnx
cd src/HRUC.PlatformServices.Functions
func host start --port 7071
```

From the repository root in VS Code, select **Debug HRUC Platform Services** and
press F5. The task builds the shared host and starts its Debug output; breakpoints in
both libraries use the same debug session. The React development proxy already
forwards `/api` to port 7071.

The `func: host start` task uses the Azure Functions task provider. Its background
matcher releases the debugger as soon as the isolated worker reports its PID,
before application initialization. If you started the host manually, select
**Attach to .NET Functions (Running)** and choose the `dotnet` process whose command
contains `HRUC.PlatformServices.Functions.dll`; the worker PID is also printed in
the Functions terminal. Stop the previous host with Ctrl+C before starting a fresh
F5 session.

## HTTP endpoints

The host preserves the existing `/api` route prefix and function names.

| Function | Method | Route |
| --- | --- | --- |
| WritePlatformEvent | POST | `/api/logging/events` |
| GetUserDetail | GET | `/api/users/detail` |
| GetLookups | GET | `/api/lookups` |
| GetStaffingRequests | GET | `/api/staffing-requests` |
| GetStaffingRequestById | GET | `/api/staffing-requests/{id:int}` |
| GetRequisitions | GET | `/api/requisitions` |
| GetRequisitionById | GET | `/api/requisitions/{id:int}` |
| CreateRequisition | POST | `/api/requisitions` |

The migration keeps the previous HTTP authorization levels and staffing header
handling. JWT worker middleware remains disabled as it was in the original staffing
host. Notification and event-log HTTP integrations retain their existing behavior.

## Configuration

The host's `appsettings.json` combines the previous logging and staffing sections.
Environment variables from local settings or Azure App Settings override file values,
including any loaded from the optional Key Vault provider.

| Settings | Purpose |
| --- | --- |
| `FUNCTIONS_WORKER_RUNTIME=dotnet-isolated`, `AzureWebJobsStorage` | Functions runtime and storage |
| `KeyVaultUri` | Optional Key Vault configuration provider |
| `Logging__DceEndpoint`, `Logging__DcrImmutableId`, `Logging__StreamName` | Existing Log Analytics ingestion configuration |
| `SqlConnectionString` | Staffing database connection |
| `AzureAd__Instance`, `AzureAd__TenantId`, `AzureAd__ClientId` | Existing Entra JWT validation registration |
| `Notification__LogicAppUrl`, `Notification__College`, `Notification__PortalBaseUrl`, `Notification__CcRecipients` | Staffing notification integration |
| `EventLog__Url`, `EventLog__Environment`, `EventLog__ApplicationName`, `EventLog__ServiceName` | Staffing event-log integration |

Configure credentials through local settings, Azure App Settings or Key Vault.
`local.settings.json` is excluded from publish output. For a separately hosted UI,
configure CORS on the shared Function App. During local development the Vite proxy
does not require browser CORS between the UI and this host.

## Publish to the existing Function App

Build the single deployment artifact:

```powershell
dotnet publish src/HRUC.PlatformServices.Functions/HRUC.PlatformServices.Functions.csproj --configuration Release
```

The output is `src/HRUC.PlatformServices.Functions/bin/Release/net10.0/publish`.
It contains both `HRUC.Staffing.dll` and `HRUC.LoggingAndAudit.dll`, alongside the
metadata for all eight endpoints. The VS Code **Deploy to Function App** configuration
uses this path and runs the `publish (functions)` task.

The existing Azure target is `func-dashboard-dev-uks-001` in
`HRUC-Automation-RG`, using .NET 10 isolated on Flex Consumption. After publishing
the Release artifact above, deploy it from this solution directory:

```powershell
Push-Location src/HRUC.PlatformServices.Functions/bin/Release/net10.0/publish
try {
    func azure functionapp publish func-dashboard-dev-uks-001 --no-build --dotnet-isolated --dotnet-version 10.0 --subscription 6a490522-c578-4365-bf3a-2287d5845841
} finally {
    Pop-Location
}
```

The API base URL is
`https://func-dashboard-dev-uks-001-bfekabckbbhpc5bq.uksouth-01.azurewebsites.net/api`.
Azure App Settings contain the combined application configuration, including the
deployed portal URL for notification links. Local settings are not uploaded.
Flex Consumption configures the worker runtime through the Function App runtime
configuration rather than a `FUNCTIONS_WORKER_RUNTIME` app setting.

Deployment success does not establish database connectivity. If a database-backed
endpoint returns HTTP 500, check Application Insights for the SQL exception and
the SQL server's network access rules. The first deployment on 2026-10-08 confirmed
all eight functions were registered, but SQL rejected the app's outbound address;
the SQL firewall was left unchanged at the user's request.

Use that host project when deploying to your existing Function App. Confirm the app
uses the .NET 10 isolated worker runtime and has both sets of settings above. A
deployment of the shared host replaces the app's package as one unit; do not deploy
either class library separately. See Microsoft's
[isolated worker guide](https://learn.microsoft.com/en-us/azure/azure-functions/dotnet-isolated-process-guide)
for runtime configuration.

The retired `api/HRUC.Functions` host's configuration and generated local files were
preserved in the ignored repository directory `.local/migration-backups/HRUC.Functions`.

