# HRUC Logic Apps Standard configuration

## Important: SQL connector validation

The supplied `connections.json` changes the built-in SQL service-provider connection from `connectionString` to a proposed `managedIdentity` parameter set, with `serverName` and `databaseName` fields. Microsoft confirms the built-in SQL connector supports managed identity, but the exact serialized parameter-set keys for your installed connector version could not be verified from the publicly documented connector reference. **Before deployment**, use the Logic Apps Standard designer to recreate `sql` using **Managed identity > System-assigned**, then compare and prefer the resulting `serviceProviderConnections.sql` block. Retain the connection alias `sql` so workflows continue referencing it. Do not deploy this provisional SQL block unvalidated.

## Files
- `connections.json` and `parameters.json`: source controlled. The latter remains `{}` because no workflow-level parameters were provided.
- `local.settings.example.json`: source-controlled reference only; copy to ignored `local.settings.json` locally and fill in required runtime settings using your existing working file as the base.
- `environments/*.appsettings.example.json`: nonsecret environment-specific settings for a pipeline/infra deployment (not files automatically loaded by Logic Apps).
- `.gitignore.additions`: rules to merge into repo `.gitignore`.

## Deployment
1. Provision Logic App Standard, supporting storage, and Office 365 API connection separately in each environment.
2. Enable the Logic App system-assigned managed identity.
3. Create the corresponding Entra principal as a contained database user and grant least-privilege SQL permissions in the correct database.
4. Set the SQL_SERVER_NAME, SQL_DATABASE_NAME and OFFICE365_* application settings on each Azure Logic App resource. The Outlook API connection must exist and be properly authorized; the `authentication` object in `connections.json` is used by Logic Apps to access its connection token store and does not mean Outlook itself has switched to MI.
5. Validate/recreate the SQL built-in connection using the workflow designer; deploy workflow code and test both SQL and Outlook actions.
6. Keep existing required host/storage/site settings from deployed infrastructure; do not replace the Azure app settings wholesale with only the example environment settings.

## Local development
System-assigned MI on the deployed Logic App is **not available when running locally**. To execute SQL actions locally, you may need a separate developer-specific SQL connection (for example Entra authentication or a local-only connection string) and a local connections.json variant; do not commit developer credentials. Likewise, local invocation of the Office 365 managed connection can require a temporary raw connection key according to Microsoft guidance.

## Security
The originally supplied local.settings.json included a full storage account key and SQL admin password. Rotate the exposed storage key and SQL admin password, and review whether they exist in Git history, logs, backups or deployment artifacts. Rotate any exposed HTTP trigger SAS signature as well.
