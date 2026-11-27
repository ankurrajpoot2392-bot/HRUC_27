# Unit

Fast isolated tests with external dependencies mocked or faked.

Run `npm test` from `apps/portal-ui`. The authentication tests mock Microsoft network
calls and verify role assignment, tenant identity, restoration, token renewal and
sign-out. API tests verify Bearer headers and 401/403 behavior. Staffing tests verify
that the mock adapter uses real Entra identities and isolates requester records.
Profile tests verify separate Graph tokens, consent failure handling, nullable
directory fields, identity matching and profile preservation across token renewal.
Staffing access tests cover Finance Approver register visibility, requester ownership
across departments, direct detail/export access, creation permissions and account
changes during submission. Page-render tests verify identity context, role-aware
navigation/actions, department defaults and creation-route restrictions.

See the root `README.md` and `governance/repository-structure.json` for repository rules.
