# Portal Microsoft Entra SSO

The portal uses `@azure/msal-browser` with authorization code + PKCE. Login opens a
Microsoft popup; a dedicated `auth-redirect.html` page runs the MSAL redirect bridge.
The existing shared AuthProvider, useAuth hook and ProtectedRoute own the UI session
and role checks. Authentication is independent of any use-case feature module.

## Configuration

The supplied public registration values are defaults in
`apps/portal-ui/src/shared/config/entraConfig.ts`:

| Setting | Default |
| --- | --- |
| Client ID | `8b4d7b77-8479-4ac2-aa88-55faedc7fbb6` |
| Tenant ID | `d09920b6-7504-4433-8c2c-33102485a01d` |
| Authority | `https://login.microsoftonline.com/d09920b6-7504-4433-8c2c-33102485a01d` |
| API scope | `api://8b4d7b77-8479-4ac2-aa88-55faedc7fbb6/access_as_user` |
| Graph profile scope | `https://graph.microsoft.com/User.Read` |
| Sign-in callback | Current origin + `/auth-redirect.html` |
| Sign-out destination | Current origin + `/login` |

Optional overrides are documented in `apps/portal-ui/.env.example`. Copy that file
to `.env.local` for local overrides, or supply variables to the production build.
Vite embeds `VITE_*` values into the public bundle, so never configure a client secret.
Changing these variables requires restarting Vite or rebuilding the deployment.

The client ID is assumed to identify the SPA registration. If the supplied ID belongs
only to an API registration, set `VITE_ENTRA_CLIENT_ID` to the separate SPA client ID
and keep `VITE_ENTRA_SCOPE` pointing to the supplied API scope.

## Required Entra registration settings

1. Under **App registrations > Authentication**, add a **Single-page application**
   platform with `http://localhost:5173/auth-redirect.html` for development and
   `https://<your-portal-host>/auth-redirect.html` for deployment. If using Vite preview,
   also register `http://localhost:4173/auth-redirect.html`. Register each exact URL;
   a Web-platform redirect alone does not enable SPA token redemption. Use a stable
   development port so the actual origin matches the registration.
   Also register the `/login` URL at each origin as the post-logout return URL.
2. Under **Expose an API**, verify the supplied `access_as_user` delegated scope exists
   and is enabled. Under **API permissions** on the SPA registration, add that delegated
   permission and grant consent according to tenant policy. If SPA and API share a
   registration, verify the SPA is allowed to request this scope as well.
   Also add **Microsoft Graph > Delegated permissions > User.Read** on the SPA
   registration. Grant consent according to tenant policy; administrator consent
   may be needed if users cannot consent themselves. Sign-in asks for Graph consent
   using `extraScopesToConsent`, while API and Graph tokens are acquired separately.
3. To grant administrator access, define an enabled app role with **Value**
   `Administrator`, allowed for **Users/Groups**, on the SPA registration. Assign it
   to administrators through **Enterprise applications > Users and groups**.
   A directory administrator role does not automatically grant this application role.
   For Finance users, define an enabled Users/Groups app role with **Value**
   `FinanceApprover` and assign it through the same Enterprise application. Existing
   Finance role values can be mapped with `VITE_ENTRA_FINANCE_APPROVER_ROLE`. A Finance
   department or job title does not grant Finance Approver access.
4. By default, other authenticated users of this tenant become `Requester`. To require
   explicit access, also define/assign an app role with **Value** `Requester` and build
   with `VITE_ENTRA_REQUIRE_APP_ROLE=true`, which accepts any of the three configured
   app roles. Existing role values can be configured using `VITE_ENTRA_ADMIN_ROLE`,
   `VITE_ENTRA_FINANCE_APPROVER_ROLE` and `VITE_ENTRA_REQUESTER_ROLE`. Enterprise application
   **Assignment required** can further restrict which users may sign in.

No implicit-grant setting or client secret is needed. No tenant settings are changed
by this repository change.

## Sessions and data

After login and after restoring a cached sign-in, the shared authentication service
acquires a Graph `User.Read` token and requests `/me` with an explicit `$select` for
name, email, UPN, given name, surname, department, job title and office location.
These values are stored in the in-memory `UserInfo` projection and are available to
every component through `useAuth().user`. App role assignments remain sourced from
the ID-token claims and are exposed as `user.appRoles`; `user.role` remains the app's
mapped Requester/FinanceApprover/Administrator role. When multiple roles are assigned,
Administrator takes precedence over FinanceApprover, which takes precedence over
Requester. Graph profile fields do not grant permissions.

The topbar, sidebar and page identity summary display the assigned Entra role values
from `user.appRoles`. Multiple roles appear separated by commas; an absent or empty
roles claim shows `No assigned role`. Entra's separate app-role display names are not
included in that claim. Access checks continue to use the mapped `user.role`.

Unset directory fields are `null` after a successful profile request. If Graph fails
or consent is missing, authentication continues with token-derived identity and
`useAuth().profileError` explains the failure. Extended fields may then be `undefined`.
The profile fetch has a ten-second timeout. API token renewal preserves loaded
profile values without fetching Graph on every request. A full reload fetches a fresh
profile, and sign-out clears it. No additional browser persistence is added for profiles.

To use the profile in a component:

```tsx
const { user, profileError } = useAuth();
const name = user?.name;
const email = user?.email;
const role = user?.role;
const department = user?.department;
const jobTitle = user?.jobTitle;
const officeLocation = user?.officeLocation;
```

Non-React adapters can read `getAuthSession()?.user` from the shared `authSession.ts`.
See [Microsoft Graph get user](https://learn.microsoft.com/en-us/graph/api/user-get?view=graph-rest-1.0)
and [MSAL resource scopes](https://learn.microsoft.com/en-us/entra/msal/javascript/browser/resources-and-scopes)
for the profile permission and token resource requirements.

The application dashboard shows the signed-in user's identity, role and department;
application tiles stay unchanged. Staffing overview, request history, creation and
details also show this context. Requesters see only requests matching their user ID.
Finance Approvers and Administrators see all requests, dashboard totals and the full
exportable register. The creation route is available to Requesters. Department is
currently profile context and an editable request-form default, with no department
access filter or approval decision attached to it.

MSAL owns its token cache in sessionStorage. Reloads restore only the selected active
account and acquire a current token silently. Old demo localStorage credentials are
removed on startup. An expired session requiring user interaction returns to sign-in;
background API requests never open authentication popups. Sign-out clears the portal
session and redirects through Microsoft sign-out.

The shared Axios client acquires a current access token for each API call and uses it
as a Bearer token. A 401 clears the selected session so protected routes return to
login. A 403 does not sign the user out.

The current application/staffing APIs still use in-memory mock data; they do not call
a deployed backend. Mock staffing records use the real signed-in tenant/object ID for
ownership. New Requesters start with no seed requests because the numeric seed owners
represent demo users. New submissions still reset on a full page reload.

UI role checks and browser-side mock filtering are presentation behavior. When a real
API is connected, it must validate token signature, issuer, tenant, audience, expiry,
`access_as_user` scope and permissions, and resolve the Entra object ID to its database
user ID. The API must enforce ownership and role authorization itself. Do not trust
the user ID or role sent from a browser. This change does not add a backend.

## Verification

From `apps/portal-ui`, run `npm test` and `npm run build`. The build must emit both
`dist/index.html` and `dist/auth-redirect.html`; deploy both pages and their assets.
The host must serve `/auth-redirect.html` as that file rather than rewriting it to
the React index page.

With `npm run dev`, verify in a browser using real HRUC accounts:

- Sign in from a protected URL; finish the popup and return to that URL.
- Check the name and role, reload, and confirm the session restores.
- Verify `user.department`, `user.jobTitle`, `user.email` and `user.officeLocation`
  against the signed-in user's Entra directory profile. Inspect `profileError` if they
  are unavailable; sign out and sign in again to request missing Graph consent.
- Cancel the popup, then retry; block popups and verify the helpful error.
- With two Requester accounts, confirm each new request has its signed-in owner and
  neither account sees the other's requests, even within the same department. Assigned
  Finance Approvers and Administrators see all requests and details across departments.
- Verify a Finance Approver sees full-register exports and cannot open the creation
  route. A Requester in the Finance department still sees only their own records.
- Enable required app roles and verify an unassigned account is denied.
- Sign out; confirm Microsoft sign-out completes and protected routes require login.

Tenant sign-in cannot be verified without the registered callback, consent and an
interactive HRUC account.

Microsoft references: [MSAL sign-in and redirect bridge](https://learn.microsoft.com/en-us/entra/msal/javascript/browser/login-user),
[SPA token acquisition](https://learn.microsoft.com/en-us/entra/identity-platform/scenario-spa-acquire-token),
[app roles](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps).
