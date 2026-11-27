# Auth

Shared Microsoft Entra authentication for every portal use case. `entraAuth.ts` owns
the MSAL instance, login, cached-session restoration, silent token renewal and logout.
`AuthContext.tsx` exposes the session to React. `authSession.ts` exposes the same
in-memory projection to API/mock adapters; credentials and tokens are never copied
to the old `hruc_token` / `hruc_user` localStorage entries.

Interactive login shares one pending operation and exposes `isSigningIn`,
`canRetrySignIn` and the current error through `useAuth()`. This state survives
login-page remounts and includes Graph/database profile loading. The existing
**Sign in with Microsoft** button stays enabled while waiting for the popup
response, and is disabled during initialization and profile loading. If the popup
was closed while MSAL is still waiting, clicking the same button again calls
`login({ retry: true })`, enabling MSAL's
`overrideInteractionInProgress` recovery. Superseded results and cancellations
cannot replace the current session or its sign-in state; no automatic retry occurs.
The popup response timeout is five minutes to allow account selection and MFA.

`entraUser.ts` maps the tenant/object ID and Entra app-role claims to `UserInfo`.
Administrators and Finance Approvers must have their configured app roles; other users become Requesters
unless `VITE_ENTRA_REQUIRE_APP_ROLE=true` requires an explicit role assignment.
The mapped roles are `Administrator`, `FinanceApprover` and `Requester`. If multiple
roles are assigned, Administrator takes precedence, then FinanceApprover. The context
also exposes `isAdmin`, `isFinanceApprover` and `isRequester` for consumers.

`entraProfile.ts` retrieves the signed-in user's Microsoft Graph `/me` profile using
a separate `User.Read` token. Sign-in requests consent for that permission, and both
login and cached-session restoration load the profile before publishing the session.
API token renewal preserves the established profile and roles without calling
Graph for each API request. Graph failure leaves the authenticated session available
and exposes `profileError`; missing directory attributes are `null` in a loaded profile.
After each successful Graph profile fetch, the mapped profile is printed to the browser
console and, when `VITE_APPLICATIONINSIGHTS_CONNECTION_STRING` is configured, sent as
an `EntraProfileDiagnostic` custom event to Application Insights (and its connected
Log Analytics workspace). This includes personal data and occurs on every login or
session restoration that fetches the profile.

Failed requests through the shared Axios client, fetch-based API clients, user-detail
lookup and Microsoft Graph are reported to Application Insights as exceptions. These
events include the client, HTTP method, sanitized endpoint, status and failure category;
they omit request/response bodies, authorization tokens and user email headers. Local
client-side validation errors that do not make an API request are not included.
`VITE_LOG_LEVEL` sets the minimum level (`verbose`, `debug`, `information`, `warning`,
`error` or `critical`); it defaults to `information`. Profile diagnostics are `debug`,
API failures are `error`, and the user-detail fallback messages are `warning`. Set it
to `none` or `off` to disable console and Application Insights logging from this logger.
Vite embeds `VITE_*` values in the browser bundle, so this connection string is client-visible
and must not be treated as a secret. For deployed builds, provide it from deployment configuration;
Key Vault can supply that configuration during the build or release, not directly to browser code.

In a React component, use the existing hook to read shared values:

```tsx
const { user, profileError, isLoading } = useAuth();
const userName = user?.name;
const userEmail = user?.email;
const userRole = user?.role;
const assignedAppRoles = user?.appRoles;
const userDepartment = user?.department;
const userJobTitle = user?.jobTitle;
const userOfficeLocation = user?.officeLocation;
```

Other available profile fields are `entraObjectId`, `displayName`, `givenName`,
`surname` and `userPrincipalName`. Extended profile fields may be `undefined` if Graph
has not loaded successfully; `profileError` describes the failure. Do not infer an
authorization role from a person's department or job title.

Outside React, read `getAuthSession()?.user` from `authSession.ts`. That is a snapshot;
React consumers should use `useAuth()` to receive updates. All profile values are
cleared with the session on sign-out.

The reusable `UserIdentitySummary` component shows name, role and directory department
on application and staffing pages. It, the topbar and the sidebar use `getEntraRoleLabel`
from `roleDisplay.ts` to show the exact Entra role values in `user.appRoles`, separated
by commas when several roles are assigned. An empty or missing claim shows
`No assigned role`. These labels use app-role values, not the separate display names
configured in Entra. `user.role` remains the mapped role used for access checks.
Staffing-specific visibility rules live in
`use-cases/staffing-request/staffingAccess.ts`, separate from shared identity handling.

See [Entra SSO setup](../../../../../docs/security/entra-sso.md) for configuration,
registration requirements and browser verification.

See the root `README.md` and `governance/repository-structure.json` for repository rules.
