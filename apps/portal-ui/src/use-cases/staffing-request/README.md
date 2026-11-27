# Staffing Request

Temporary staffing request UI: forms, views, route composition and view models only.

## Identity and request visibility

All pages consume the shared Entra session through `useAuth()` and display the user's
name, mapped role and directory department. `staffingAccess.ts` defines the current
presentation/mock-adapter permissions:

| Role | Request visibility | Create requests | Export register |
| --- | --- | --- | --- |
| Requester | Own requests, matched by the signed-in tenant/object ID | Yes | No |
| FinanceApprover | All requests across requesters and departments | No | Yes |
| Administrator | All requests across requesters and departments | No | Yes |

The overview, request list, request detail and export paths share this policy. Changing
the signed-in user or role reloads the pages and discards stale responses. The create
route is restricted to Requesters, and the mock adapter also checks submission access
and prevents assigning a pending request to a different user after an account switch.

The new-request form starts with the directory department when present, including
departments absent from the prototype choices. The department remains editable; it
does not restrict visibility or grant Finance access. Finance visibility comes from
an Entra app-role assignment, configured by `VITE_ENTRA_FINANCE_APPROVER_ROLE` (default
`FinanceApprover`). No approval or rejection action is implemented in this phase.

These APIs still use in-memory mock records, which reset on a full reload. The future
backend must enforce the same ownership and role checks against validated tokens.

See the root `README.md` and `governance/repository-structure.json` for repository rules.
