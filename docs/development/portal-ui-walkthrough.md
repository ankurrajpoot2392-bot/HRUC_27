# Portal UI: startup, navigation and debugging

This guide follows the current React/TypeScript code in `apps/portal-ui`. It is for a
programmer who wants to understand what runs, find a click handler, trace its data,
and change the UI without having to know the whole React ecosystem first.

The normal journey is **sign in → application dashboard → staffing overview → request
history or new request → request detail**. A bookmarked protected URL can skip the
dashboard after sign-in. The browser URL determines which page React displays.

Read in order for the complete journey, or use these entry points:

- [Start the application](#start-the-application)
- [What loads first](#what-loads-first)
- [The screen map](#the-screen-map)
- [Sign-in and user information](#sign-in-and-user-information)
- [The application dashboard](#the-application-dashboard)
- [The staffing screens](#the-staffing-screens)
- [Every navigation and action button](#every-navigation-and-action-button)
- [User roles and request visibility](#user-roles-and-request-visibility)
- [Where state and data live](#where-state-and-data-live)
- [Debug an action from click to result](#debug-an-action-from-click-to-result)
- [Where to make common customisations](#where-to-make-common-customisations)
- [Known prototype behaviours](#known-prototype-behaviours)

## Start the application

Open a terminal in `apps/portal-ui` and run:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173/`. [vite.config.ts][vite] fixes the development port at
5173 and uses `strictPort: true`, so Vite fails if that port is occupied rather than
silently choosing a port that is absent from your Entra redirect registration.

The project scripts in [package.json][package] also provide:

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Vitest regression suite. |
| `npm run build` | Type-check the application and generate the production files in `dist/`. |
| `npm run preview` | Serve the built output locally, normally on port 4173. |

For real sign-in, follow the [Entra configuration guide](../security/entra-sso.md).
The development callback is `http://localhost:5173/auth-redirect.html`. Preview and
production need their own registered callback URLs. Environment overrides go in
`.env.local`, using [.env.example][env] as the template. Restart Vite after changing
configuration; rebuild for deployment.

The `/api` development proxy points to `http://localhost:5001`. The current application
and staffing data adapters use browser memory, so opening those screens does not
require a backend running on that port. Entra and Graph still make real network calls.

## What loads first

1. The browser receives [index.html][index]. It contains `<div id="root"></div>` and
   loads `/src/main.tsx`. Vite transforms the TypeScript/JSX into browser JavaScript.
2. [main.tsx][main] imports the app, authentication provider and global CSS. Imported
   modules also initialise their module-level objects, including the MSAL instance.
3. `ReactDOM.createRoot(...).render(...)` attaches the React application to `#root`.
4. The component tree wraps `App` in `BrowserRouter` and `AuthProvider`.
   `BrowserRouter` supplies routing hooks; `AuthProvider` supplies user/session data.
5. After the provider mounts, its `useEffect` runs `restoreSession()`. That initialises
   MSAL, looks for its selected active account, acquires the application token silently,
   and loads the directory profile if an account exists. `isLoading` starts as `true`.
6. [App.tsx][app] matches the current URL. `/` redirects to `/applications`; an unknown
   URL also redirects there. Protected routes display a loading screen while the
   authentication provider is checking the session.
7. When checking finishes, `ProtectedRoute` either renders the protected layout or
   sends the user to `/login`. The login page has its own standalone layout.

React renders components and runs effects as part of its lifecycle; this is not a
single synchronous procedure that completes all authentication before rendering.
The loading checks coordinate the two activities.

```mermaid
flowchart TD
    HTML["index.html: root element"] --> Main["main.tsx: mount React"]
    Main --> Providers["BrowserRouter + AuthProvider"]
    Providers --> Routes["App.tsx: match URL"]
    Routes --> Login["/login: LoginPage"]
    Routes --> Guard["ProtectedRoute"]
    Guard -->|"Session still loading"| Wait["Loading screen"]
    Guard -->|"No authenticated user"| Login
    Guard -->|"Authenticated user"| Layout["AppLayout"]
    Layout --> Shell["Sidebar + Topbar"]
    Layout --> Outlet["Outlet: matched page"]
```

`React.StrictMode` is enabled in `main.tsx`. During development it can run an effect's
setup and cleanup an extra time. Some repeated breakpoint hits are therefore expected.
Authentication shares its restoration promise; page effects ignore cancelled results.

### The layout that surrounds each protected page

[AppLayout.tsx][layout] renders a persistent shell:

```text
AppLayout
├── Sidebar       navigation and current role/department
└── main
    ├── Topbar    title, signed-in identity and sign-out
    └── Outlet    dashboard, overview, list, form or detail
```

`Outlet` is the insertion point for the matched child route in `App.tsx`. Navigating
between child pages normally keeps the shared layout mounted and changes the content.
[ToastContainer][toast] is mounted separately by `App` to display short action messages.

## The screen map

All routes are declared in [App.tsx][app]. There is no automatic discovery of page files.

| URL | Page/component | What it does |
| --- | --- | --- |
| `/login` | [LoginPage][login] | Microsoft sign-in and sign-in errors. |
| `/applications` | [ApplicationDashboard][dashboard] | Application tiles and signed-in user context. |
| `/temporary-staffing` | Redirect | Goes to the staffing overview. |
| `/temporary-staffing/overview` | [Overview][overview] | Role-scoped totals and five recent requests. |
| `/temporary-staffing/requests` | [RequestsPage][requests] | Own history or the full register, depending on role. |
| `/temporary-staffing/new` | [NewStaffingRequest][new] | Request capture; the route also requires Requester. |
| `/temporary-staffing/requests/:id` | [RequestDetail][detail] | Displays the accessible request matching the numeric ID. |
| `/` or an unknown path | Redirect | Goes to `/applications`, then applies its authentication guard. |

`:id` is a URL parameter. `/temporary-staffing/requests/7` supplies the string `"7"`
to `useParams()`, and the detail page converts it to a number for `getById()`.
That ID is distinct from the displayed reference such as `TSR-3120`.

```mermaid
flowchart LR
    Login["Login"] -->|"Sign-in completes"| Dashboard["Application dashboard"]
    Dashboard -->|"Click Staffing tile"| Overview["Staffing overview"]
    Overview -->|"View all"| History["My Requests / All Requests"]
    Overview -->|"New staffing request: Requester"| Form["New request form"]
    History -->|"New staffing request: Requester"| Form
    Overview -->|"Click a recent row"| Detail["Request detail"]
    History -->|"Click a row"| Detail
    Form -->|"Submit successfully"| Detail
    Form -->|"My requests"| History
    Detail -->|"Back to requests"| History
```

The sidebar can navigate directly to dashboard, overview, history and, for Requesters,
creation. The normal login destination above changes when the user originally opened
a protected bookmark: login returns to that pathname, query string and fragment.

## Sign-in and user information

Start with `handleSubmit` in [LoginPage.tsx][login]. It prevents a normal browser form
submission, sets the local loading state, and calls `login()` from `useAuth()`.

The exact call chain is:

```text
LoginPage.handleSubmit()
  → AuthContext.login()
  → entraAuth.loginWithEntra()
  → msal.loginPopup()
  → completeSignIn(result, sessionVersion)
  → toUserInfo(): tenant, object ID and app roles
  → acquireTokenSilent(): separate Graph User.Read token
  → getEntraUserProfile(): Graph /me profile
  → acceptResult(): combine identity, roles and profile
  → setAuthSession(): publish the session
  → AuthProvider receives the update
  → LoginPage's user effect navigates to the destination
```

The popup returns through [auth-redirect.html][callback]. That page runs only the
MSAL redirect bridge. It does not mount React or display the application dashboard.
Both HTML entry points are included in the Vite production build.

| File | Responsibility / useful breakpoint |
| --- | --- |
| [AuthContext.tsx][context] | `login`, startup restoration, exposed context values. |
| [entraAuth.ts][entra-auth] | `loginWithEntra`, `completeSignIn`, `acceptResult`, `restoreSession`. |
| [entraUser.ts][entra-user] | `toUserInfo`: maps token identity and app-role claims. |
| [entraProfile.ts][profile] | `getEntraUserProfile`: fetches and maps directory fields. |
| [authSession.ts][session] | `setAuthSession`: the shared in-memory session changes here. |
| [entraConfig.ts][config] | Public application/tenant/scope/role configuration. |

`acceptResult()` is the final point where the application receives the combined user.
If name, department or role looks wrong everywhere, inspect the input mapping and the
published `session.user` here before debugging each screen separately.

Graph profile retrieval is optional to authentication. If it fails, the token-derived
identity can still sign in, and `profileError` describes the profile failure. `null`
means a fetched directory field is empty; an extended field can be `undefined` when
the profile was not loaded. The shared identity panel displays the unavailable state.

### Access user values from a page

All protected pages are inside `AuthProvider`. In a page under
`use-cases/staffing-request/TemporaryStaffing`, the imports look like this:

```tsx
import { useAuth } from '../../../shared/auth/useAuth';
import { getEntraRoleLabel } from '../../../shared/auth/roleDisplay';
import { getStaffingAccess } from '../staffingAccess';

function MyStaffingPage() {
  const { user, profileError } = useAuth();
  const { canCreateRequests } = getStaffingAccess(user);

  return (
    <div>
      <p>{user?.name}</p>
      <p>{user?.department ?? 'Department not available'}</p>
      <p>{getEntraRoleLabel(user)}</p>
      {profileError && <p>Directory profile unavailable</p>}
      {canCreateRequests && <p>You can submit staffing requests.</p>}
    </div>
  );
}
```

`useAuth()` also exposes `token`, `isLoading`, `error`, `login`, `logout`, `isRequester`,
`isFinanceApprover` and `isAdmin`. Additional user fields include `email`, `givenName`,
`surname`, `jobTitle`, `officeLocation`, `userPrincipalName`, `entraObjectId` and `appRoles`.
The type definitions are in [shared/types/index.ts][types].

React consumers should use the hook so session changes cause an update. Code outside
React, such as the mock data adapter, reads `getAuthSession()?.user` instead.

## The application dashboard

The dashboard is [ApplicationDashboard.tsx][dashboard], at `/applications`.

After mounting, its effect calls `applicationApi.getAll()` and stores the result using
`setApps`. The [application adapter][application-api] returns `MOCK_APPLICATIONS` from
[mockData.ts][mock-data] after a simulated delay. The page turns each item into a tile.

Clicking a tile runs `handleOpen(app)`:

1. If `app.isEnabled` is false, it returns without navigation.
2. If `app.iconKey` is `agency`, it navigates to `/temporary-staffing/overview`.

The dashboard shows identity through [UserIdentitySummary][identity-summary]. It does
not filter its tiles by role or department yet. A new application tile will need an
explicit navigation mapping as well as an enabled flag; enabling it alone does not
make `handleOpen` recognise a new destination.

**Reset demo data** calls `resetMockData()` and shows a toast. It resets the current
browser runtime's request array and reference counters, while keeping the user signed
in. The next staffing-page load reads the reset records.

## The staffing screens

### Overview: totals and recent history

[Overview.tsx][overview] calls `getDashboard()` and `getAll()` together using
`Promise.all`. It stores totals in `stats` and sorts the returned requests by submission
time before taking the first five for `recent`.

The component checks `getStaffingAccess(user)` to choose titles, requester columns,
creation buttons and export buttons. It shares [RequestsTable][table] with the history
screen. Change that component when you want the same table change in both places.

`scopeKey` contains the signed-in user ID and role. The loading effect reruns when that
key changes. `loadedFor` ensures a previous user's data is not displayed under the new
identity, and the cleanup flag ignores results belonging to a cancelled effect.

### Request history: own requests or all requests

[RequestsPage.tsx][requests] calls `staffingRequestApi.getAll()` in its effect and stores
the returned array in `requests`. The adapter applies visibility before the page receives
the records. The page does not load every request and then hide some table rows.

The same user/role key controls reloading here. If a data call fails, the page shows its
error rather than an old request list.

[RequestsTable.tsx][table] maps each record to a row. Its row `onClick` navigates to
`/temporary-staffing/requests/${r.id}`. The `showRequester` prop decides whether the
Requester column exists; it does not decide which records the user can access.

### Creation: form state and submission

[NewStaffingRequest.tsx][new] contains both the form's markup and `handleSubmit`.
Form values are local React state: `dept`, `costCentre`, `reqType`, `coverReason`,
`justification`, `estimatedCost`, and the other captured fields.

An input such as this is a **controlled input**:

```tsx
<input value={costCentre} onChange={e => setCostCentre(e.target.value)} />
```

The browser input event supplies the new value to the setter; React renders the input
from that state. Setting a plain local variable does not update the displayed form.

The initial department comes from `user.department` when present, otherwise from the
first prototype department. It is included in the options even if it is absent from
`DEPARTMENTS`. `handleDeptChange` also looks up `COST_CENTRES`; changing the department
can replace an edited cost-centre value. The user can then adjust the cost centre.

Other conditional behaviour is derived from state: extension requests reveal the
existing-member fields, and selecting Other reveals the additional-reason field.
These edits update the current page; they do not navigate or save anything yet.

Clicking **Submit staffing request** performs this sequence:

1. The form's `onSubmit` invokes `handleSubmit`; `preventDefault()` avoids reloading.
2. The handler checks creation permission, justification, required extension name,
   and a non-negative numeric estimated cost.
3. It builds a `CreateStaffingRequestPayload`, converting numbers and conditionally
   adding extension/other-reason values.
4. It sets `loading` and calls `staffingRequestApi.create(payload)`.
5. The mock adapter derives requester ID/name from the shared session, checks that the
   submitting identity has not changed, assigns an ID/reference, marks the request
   Submitted, and pushes it into `MOCK_REQUESTS`.
6. The page shows a toast and navigates to the new detail URL using `created.id`.
7. On failure, the page stays on the form and displays an error; `finally` clears loading.

The editable request `department` and the user's directory department are separate
values. Changing the request department does not change the Entra profile.

### Detail: resolving the URL parameter

[RequestDetail.tsx][detail] reads `id` with `useParams`, calls `getById(Number(id))`, and
renders the returned object. The adapter checks access again, so manually entering
another person's detail URL does not bypass the Requester ownership rule.

The page reloads when the request ID, user ID or role changes. Missing and inaccessible
requests both display Request not found. Currently its catch branch also treats any
other detail-loading error as not found; inspect that branch when connecting a real API.

## Every navigation and action button

Use this table to jump from something you see on screen to the handler you need to debug.

| Screen / control | Code to find | Result |
| --- | --- | --- |
| Login: Sign in with Microsoft | [LoginPage][login] `handleSubmit` | Starts authentication; the user effect navigates after the session changes. |
| Dashboard: Staffing tile | [ApplicationDashboard][dashboard] `handleOpen` | Goes to staffing overview when enabled and `iconKey === 'agency'`. |
| Dashboard: disabled/future tiles | Same page's `handleOpen` / static future tile | No navigation. |
| Dashboard: Reset demo data | Same page's button `onClick` | Resets mock requests/counters and shows a toast. |
| Sidebar: Applications / Application Dashboard | [Sidebar][sidebar] `onClick` | Goes to `/applications`. |
| Sidebar: Overview | Same component's `onClick` | Goes to `/temporary-staffing/overview`. |
| Sidebar: My Requests / All Requests | Same component's `onClick` | Goes to `/temporary-staffing/requests`. |
| Sidebar: New Staffing Request | Same component's conditional button | Goes to creation; visible to Requesters. |
| Sidebar: Later items | Same component's `DISABLED_ITEMS` | Disabled buttons; no handler or workflow. |
| Overview: View all | [Overview][overview] button `onClick` | Goes to request history/register. |
| Overview / history: + New staffing request | [Overview][overview] / [RequestsPage][requests] `onClick` | Goes to creation; visible to Requesters. |
| Overview / history: request row | [RequestsTable][table] row `onClick` | Goes to the record's detail URL. |
| Overview / history: Export CSV | [staffingRequestApi][staffing-api] `exportCsv` | Checks export access, builds CSV, downloads a Blob, shows a toast. |
| Overview / history: Export Excel | Same adapter's `exportExcel` | Checks access, builds an HTML table, downloads `.xls`, shows a toast. |
| Form: Department selection | [NewStaffingRequest][new] `handleDeptChange` | Updates department and its suggested cost centre. |
| Form: My requests | Same page's button `onClick` | Leaves the form for history; unsaved form state is discarded when the page unmounts. |
| Form: Save draft | Same page's button `onClick` | Only shows a demonstration toast; there is no draft storage. |
| Form: Submit staffing request | Same page's form `onSubmit` → `handleSubmit` | Creates the record, then navigates to its detail page. |
| Detail: Back to requests | [RequestDetail][detail] button `onClick` | Goes to history/register, including on the not-found screen. |
| Topbar: Sign out icon | [Topbar][topbar] `handleLogout` | Clears the session through `logout()`, navigates locally to login, and starts Microsoft logout redirection. |

CSV/Excel exports are browser-generated downloads, so no download API request is
expected in the Network panel. Their column order and filenames live in the adapter.

## User roles and request visibility

[entraUser.ts][entra-user] normalises assigned Entra app-role values into the app's
`user.role`. Configuration can change the claim strings it expects. If several roles
are assigned, the mapped priority is Administrator, then FinanceApprover, then Requester.
`user.appRoles` preserves the assigned claim strings separately.

The topbar, sidebar and page identity summary display `user.appRoles` through
[`getEntraRoleLabel`](../../apps/portal-ui/src/shared/auth/roleDisplay.ts). Multiple
roles appear separated by commas; missing or empty role claims show `No assigned role`.
These are Entra app-role **values**, rather than the portal's separate display names.
The permission checks below continue to use the mapped `user.role`.

| Mapped role | Records visible | Can create | Can export |
| --- | --- | --- | --- |
| Requester | Only records with `requesterId === user.id` | Yes | No |
| FinanceApprover | All records across requesters and departments | No | Yes |
| Administrator | All records across requesters and departments | No | Yes |

The feature rules are in [staffingAccess.ts][access]:

- `getStaffingAccess(user)` returns the page/navigation capabilities.
- `canViewStaffingRequest(user, request)` checks the all-request permission or ownership.
- The mock adapter uses these same rules for list, totals, detail, creation and export.
- [ProtectedRoute][guard] applies the creation route's Requester requirement.

Department is currently context and a form default, not an access filter. A Requester
in Finance still sees only their own requests. A Finance Approver in another department
still has the full register. The default sign-in policy maps otherwise permitted tenant
users to Requester; `VITE_ENTRA_REQUIRE_APP_ROLE=true` requires a recognised assignment.

Application tile access and staffing request visibility are separate decisions. The
dashboard currently makes no user/role/department decision about which tiles to show.

## Where state and data live

| Kind of information | Owner | What happens when you leave or reload |
| --- | --- | --- |
| Current route | Browser URL + `BrowserRouter` | In-app `navigate()` changes the matched screen without a full document load. |
| Local form fields and page loading/error state | Component `useState` | Typically discarded when that page unmounts. |
| Shared identity/profile and application token projection | [authSession.ts][session], exposed by `AuthProvider` | Available across pages; cleared by sign-out; reconstructed after a full reload. |
| Authentication cache | MSAL, configured for sessionStorage | Used to restore the selected account and tokens. |
| Application tiles | `MOCK_APPLICATIONS` in [mockData.ts][mock-data] | Loaded again from the source data. |
| Staffing records | `MOCK_REQUESTS` in the same module | Survive normal navigation in the same loaded app; reset on a full document reload. |
| Brief action messages | `ToastContainer` state | Removed after about 2.6 seconds. |

`useState` is a state value plus a setter, `useEffect` runs work after rendering when
its dependencies change, and `useAuth` is a project hook reading shared context. Props
are inputs supplied by a parent, such as the `requests` array passed to `RequestsTable`.
`navigate(...)` changes the route; it does not call the destination page's functions
directly. The router renders that page, then the page's effect loads its own data.

### The API boundary to change when connecting a backend

The page-facing functions in [staffingRequestApi.ts][staffing-api] currently simulate
an API with promises and short delays. `getAll`, `getById`, `create` and `getDashboard`
do not use Axios or a database. Keep this page-facing boundary when replacing the mock
implementation so screen components do not need to know the transport details.

[axiosClient.ts][axios] is prepared for real `/api` calls. It acquires a current
application token, adds the Bearer header, and invalidates the shared session on 401.
Graph uses its own token and direct fetch in `entraProfile.ts`. The backend must apply
ownership and role authorisation itself when real request data is connected.

## Debug an action from click to result

### Trace a complete request submission

1. Run Vite and open browser developer tools with F12. Use Sources to locate the source
   TSX/TS modules. If the browser groups them differently, search for the filename.
2. Put a breakpoint at the start of `handleSubmit` in `NewStaffingRequest.tsx`.
3. Fill the form and submit. If this breakpoint is never hit, check the form `onSubmit`,
   the button's disabled state, and the route/role that rendered the page.
4. Inspect the local field values and the built `payload`. Check the explicit early
   returns before blaming navigation or the data adapter.
5. Put a breakpoint inside `staffingRequestApi.create`. Inspect the current session user,
   generated record and `MOCK_REQUESTS.push(newRequest)`.
6. Return to the page breakpoint after `await ...create(payload)`. Inspect `created.id`,
   then step over `navigate(...)` and observe the URL.
7. Break at the effect in `RequestDetail.tsx`, then at `getById`. Confirm the URL ID
   resolves to the same record and the active user can view it.

The Network panel will not show a staffing POST for this flow today because creation
is in memory. It will show real Microsoft requests during sign-in/profile retrieval.

### Symptom-to-breakpoint reference

| Symptom | Inspect first |
| --- | --- |
| Startup is stuck on Loading | `AuthContext` restoration effect; `restoreSession`; pending MSAL/Graph requests and Console errors. |
| Microsoft reports AADSTS50011 | Actual callback URL in `entraConfig` and the matching SPA registration; see the [SSO setup guide](../security/entra-sso.md). |
| Login succeeds but a profile field is missing | `completeSignIn`, `getEntraUserProfile`, `profileError`, Graph consent and the actual directory value. |
| Role is wrong everywhere | `toUserInfo`, the assigned app-role claim strings, and `VITE_ENTRA_*_ROLE` configuration. |
| Staffing tile does not open | `app.isEnabled`, `app.iconKey`, `ApplicationDashboard.handleOpen`. |
| No new-request button | `user.role` and `getStaffingAccess(user).canCreateRequests`. |
| Requester sees no seeded records | Compare `user.id` with seed `requesterId`; Entra string IDs do not match the numeric demo owners. |
| List/totals seem out of date after identity changes | The effect's `scopeKey`, `loadedFor`, cancellation flag, and adapter visibility. |
| Detail displays Request not found | Numeric route ID, record existence, current user and `canViewStaffingRequest`; also inspect the catch branch. |
| Department change changes cost centre | `handleDeptChange` and `COST_CENTRES`. |
| Save draft does not persist | Its handler only calls `toast()`; draft saving is not implemented. |
| Request disappears on refresh | `MOCK_REQUESTS` is module memory; no database write occurred. |
| Excel opens with a format warning | `exportExcel` produces HTML with an `.xls` extension, not a native workbook. |
| A styling change has no effect | Browser Elements/Computed styles, CSS selector, later overrides and inline `style` values. |

For temporary diagnostic output, log selected identity/payload values rather than the
whole authentication result. Most action data is visible directly in breakpoint locals.
Repeated renders or effect hits in development may come from StrictMode, not a duplicate
user click. A missing button and a failed API authorisation are different layers; inspect both.

## Where to make common customisations

### Change a heading, label, icon or layout

| Desired change | Main file/location |
| --- | --- |
| Login copy and sign-in button | [LoginPage.tsx][login] returned JSX. |
| Tile names/descriptions/enabled flags | `MOCK_APPLICATIONS` in [mockData.ts][mock-data]. |
| Tile visual layout/icons/destination | [ApplicationDashboard.tsx][dashboard], `ICON_SVGS`, `ACCENTS`, `handleOpen`. |
| Left navigation labels and disabled items | [Sidebar.tsx][sidebar], navigation markup and `DISABLED_ITEMS`. |
| Topbar page titles | [Topbar.tsx][topbar], `PAGE_TITLES` and its detail fallback. |
| Identity/department panel on multiple screens | [UserIdentitySummary.tsx][identity-summary]. |
| Request table columns or row navigation | [RequestsTable.tsx][table]. |
| Overview KPI cards | [Overview.tsx][overview] and [KpiCard.tsx][kpi]. |
| Status appearance | [StatusPill.tsx][status]. |
| Dates/currency | [shared/utils/format.ts][format]. |
| Brand component | [HrucBrand.tsx][brand]. |
| Colours, spacing, responsive layout | [styles/globals.css][css]; also check local inline styles. |

`className="btn-primary"` connects JSX to the `.btn-primary` CSS rule. The global CSS
contains theme variables such as `--hruc-purple`. An inline `style={{ ... }}` can override
a stylesheet value, so inspect both when changing a component's appearance.

### Add a new protected page

1. Create the page in the relevant feature module.
2. Import it in `App.tsx`.
3. Add its route inside the existing protected `AppLayout` route, for example:

```tsx
<Route path="/temporary-staffing/guidance" element={<GuidancePage />} />
```

4. Add the navigation button in `Sidebar.tsx` and a title in `Topbar.tsx`.
5. If access is restricted, apply both the route guard and the feature capability/data
   rules appropriate to the action. A hidden navigation button does not protect a URL.

The existing `use-case-registry.example.ts` is a skeleton/example, not the mechanism
used to register these live routes. Creating a page or changing that example alone
does not add a route to `App.tsx`.

### Add a captured request field

Update the complete field path, rather than only adding an input:

| Step | Change |
| --- | --- |
| Define the shape | Add it to `CreateStaffingRequestPayload` and, if saved/displayed, `StaffingRequest` in [shared/types][types]. |
| Capture the value | Add `useState`, an input/textarea and its `onChange` in [NewStaffingRequest][new]. |
| Validate and submit | Add the validation and payload property to `handleSubmit`. |
| Store it | Map the payload property into the new record in [staffingRequestApi.create][staffing-api]. |
| Display it | Add it to [RequestDetail][detail], and to [RequestsTable][table] if it needs a column. |
| Export it | Extend headers and row values in both export functions if required. |
| Verify it | Extend appropriate feature tests; include backend contract/storage changes once a real API exists. |

Many visible required labels are CSS classes, not complete validation rules. Read the
actual `handleSubmit` checks when adding a mandatory field. Form state initialisers run
when the component mounts; they are not automatically reapplied on every render.

### Change access or add department rules later

Keep shared Entra identity mapping in `shared/auth`. Put staffing-specific capabilities
and visibility in `staffingAccess.ts`. The page buttons, navigation and mock adapter
already consume that module. If creation permissions change, update the additional
Requester route guard in `App.tsx` as well; otherwise it can disagree with the buttons.

Department-based access is not currently implemented. Before adding it, define how
empty directory departments and cross-department submissions should behave, and enforce
the agreed rule in the real backend as well. The application dashboard's future tile
decisions belong in its presentation/use-case orchestration, not in the login page.

### Add another directory profile field

Update the Graph `$select` and mapping in `entraProfile.ts`, the `EntraUserProfile` type,
and the consuming UI. The shared session already carries the profile to other pages.
Preserve the distinction between profile attributes and assigned application roles.

## Known prototype behaviours

- Staffing records and application tiles are mocks. In-app navigation retains newly
  submitted records in that loaded browser instance; full refresh resets the records.
  Different tabs/users do not share a central database register in this prototype.
- Numeric seed owners are demo users. Real Requesters start with an empty history until
  they submit requests in the current runtime. Finance Approvers and Administrators see
  the seeds because they have all-request visibility.
- Save draft only shows a toast, despite its demonstration wording. It does not write
  localStorage, call an API or restore a draft later.
- Export Excel creates an HTML table file named `.xls`; it is not an `.xlsx` generator.
- Reset demo data is visible on the application dashboard and resets all mock records
  in that runtime. It does not reset authentication or update a database.
- Several fields have demonstration defaults, including justification, estimated cost
  and the confirmation checkbox. Review them when preparing a real request journey.
- All created requests have status Submitted. Urgency/confirmation are captured values;
  there are no approval, rejection, clarification or downstream integration actions.
- Department does not grant privileges. Finance Approver visibility requires its app role.
- API token renewal preserves the profile; it does not refresh Graph on every call.
  A full application reload fetches the profile again when the session restores.
- The current shared auth layer does not read the Windows username directly. Existing
  Microsoft sessions can be used during sign-in, and tenant policies can still require interaction.

These behaviours explain the current code. The backend folders elsewhere in the
repository do not by themselves mean these UI adapters are connected to deployed services.

### A useful order for your first code-reading pass

Read `main.tsx`, then `App.tsx`, `ProtectedRoute.tsx`, and `AppLayout.tsx`. Trace one
successful login through `LoginPage` and `entraAuth`. Follow the Staffing tile into
`Overview`, then read `RequestsTable` and `RequestDetail`. Finally trace a submission
from `NewStaffingRequest.handleSubmit` into `staffingRequestApi.create`. That covers the
entry point, shared shell, identity, navigation, local state and data boundary.

[index]: ../../apps/portal-ui/index.html
[main]: ../../apps/portal-ui/src/main.tsx
[app]: ../../apps/portal-ui/src/App.tsx
[package]: ../../apps/portal-ui/package.json
[vite]: ../../apps/portal-ui/vite.config.ts
[env]: ../../apps/portal-ui/.env.example
[callback]: ../../apps/portal-ui/auth-redirect.html
[guard]: ../../apps/portal-ui/src/shared/auth/ProtectedRoute.tsx
[layout]: ../../apps/portal-ui/src/shared/components/AppLayout.tsx
[sidebar]: ../../apps/portal-ui/src/shared/components/Sidebar.tsx
[topbar]: ../../apps/portal-ui/src/shared/components/Topbar.tsx
[toast]: ../../apps/portal-ui/src/shared/components/Toast.tsx
[context]: ../../apps/portal-ui/src/shared/auth/AuthContext.tsx
[entra-auth]: ../../apps/portal-ui/src/shared/auth/entraAuth.ts
[entra-user]: ../../apps/portal-ui/src/shared/auth/entraUser.ts
[profile]: ../../apps/portal-ui/src/shared/auth/entraProfile.ts
[session]: ../../apps/portal-ui/src/shared/auth/authSession.ts
[config]: ../../apps/portal-ui/src/shared/config/entraConfig.ts
[identity-summary]: ../../apps/portal-ui/src/shared/components/UserIdentitySummary.tsx
[types]: ../../apps/portal-ui/src/shared/types/index.ts
[login]: ../../apps/portal-ui/src/use-cases/pages/Login/LoginPage.tsx
[dashboard]: ../../apps/portal-ui/src/use-cases/pages/ApplicationDashboard/ApplicationDashboard.tsx
[application-api]: ../../apps/portal-ui/src/use-cases/api/applicationApi.ts
[mock-data]: ../../apps/portal-ui/src/use-cases/data/mockData.ts
[overview]: ../../apps/portal-ui/src/use-cases/staffing-request/TemporaryStaffing/Overview.tsx
[requests]: ../../apps/portal-ui/src/use-cases/staffing-request/TemporaryStaffing/RequestsPage.tsx
[new]: ../../apps/portal-ui/src/use-cases/staffing-request/TemporaryStaffing/NewStaffingRequest.tsx
[detail]: ../../apps/portal-ui/src/use-cases/staffing-request/TemporaryStaffing/RequestDetail.tsx
[table]: ../../apps/portal-ui/src/use-cases/staffing-request/components/tables/RequestsTable.tsx
[staffing-api]: ../../apps/portal-ui/src/use-cases/staffing-request/api/staffingRequestApi.ts
[access]: ../../apps/portal-ui/src/use-cases/staffing-request/staffingAccess.ts
[axios]: ../../apps/portal-ui/src/shared/api-client/axiosClient.ts
[format]: ../../apps/portal-ui/src/shared/utils/format.ts
[kpi]: ../../apps/portal-ui/src/shared/components/KpiCard.tsx
[status]: ../../apps/portal-ui/src/shared/components/StatusPill.tsx
[brand]: ../../apps/portal-ui/src/shared/components/HrucBrand.tsx
[css]: ../../apps/portal-ui/src/styles/globals.css
