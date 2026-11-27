# Portal Ui

Single reusable React/TypeScript portal for all HRUC use cases. Use cases appear as independent tiles/widgets/routes while sharing shell, auth, navigation and design system.

See the root `README.md` and `governance/repository-structure.json` for repository rules.

## Development

Start with the [UI developer walkthrough](../../docs/development/portal-ui-walkthrough.md)
for the loading sequence, screen/button map, debugging paths and customisation guide.

Run `npm install`, then `npm run dev`. Use `npm test` for authentication regression
tests and `npm run build` for the TypeScript/production build.

Login uses Microsoft Entra SSO. See [SSO setup](../../docs/security/entra-sso.md)
for redirect registration, scopes and role assignments. Public settings can be
overridden using `.env.example` as a template.

The API URL is configured by `VITE_API_BASE_URL` and read centrally in
[`src/shared/config/apiConfig.ts`](src/shared/config/apiConfig.ts). Both fetch clients
and the shared Axios client use this setting.

| Command | Settings file | API target |
| --- | --- | --- |
| `npm run dev` | [`.env.development`](.env.development) | `/api`, proxied to `http://localhost:7071/api` |
| `npm run build` | [`.env.production`](.env.production) | `https://func-dashboard-dev-uks-001-bfekabckbbhpc5bq.uksouth-01.azurewebsites.net/api` |

During `npm run dev`, Vite forwards API requests to
`http://localhost:7071/api`, so run the shared Functions host from
`apis/HRUC.PlatformServices/src/HRUC.PlatformServices.Functions` with `func start`
as well (or select **Debug HRUC Platform Services** in VS Code and press F5).
Browser Network tools show the UI origin on port 5173;
the Functions host receives the forwarded request on port 7071.

For a different API, change the appropriate settings file or override
`VITE_API_BASE_URL` in `.env.development.local` or `.env.production.local` (ignored
by Git). Include `/api` in the URL and configure the API to allow the UI origin
through CORS when calling it directly. The deployed Function App already allows
the Azure portal UI's origin.

Business justification downloads use the portal's existing API sign-in.
The Function App's storage identity needs read access to the attachment
container so the authenticated API can stream those files.

Vite embeds production settings into the JavaScript during `npm run build`.
Deploy the resulting `dist` directory to Azure. Changing App Service settings after
uploading `dist` does not change the API URL in that existing build. Rebuild and
redeploy after editing `.env.production`. Restart Vite after editing development
settings. `npm run preview` serves the production build and uses its Azure API URL.
See [Vite's environment and mode guide](https://vite.dev/guide/env-and-mode).
Failed user-detail lookups produce a console warning.
