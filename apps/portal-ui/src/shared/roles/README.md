# Role selection UI

This is a static UI flow. `roleUiStore.ts` contains demo roles and a shared, in-memory selected label. It does not modify authentication, API headers, permissions or request data. Reloading the app clears the selected label.

## Current flow

- The Microsoft sign-in button opens `RoleSelectionDialog` when there is more than one UI role. Proceed stores the choice and calls the existing Microsoft login handler. Closing the popup does not sign in.
- With one UI role, the popup is skipped and that label is selected before the existing sign-in handler runs. With no UI roles, the existing sign-in handler runs without a role selection.
- `RoleSwitcher` appears in the application dashboard and staffing headers. It confirms a different choice before updating the selected label. Cancel, close and Escape retain the previous choice.
- Signing out clears the UI selection.

## API integration points

1. Replace the demo options with the user's actual assigned roles using `setRoleUiOptions([{ id, label }, ...])`. Use the same list for the login picker and header.
2. Run the picker after Microsoft sign-in and assigned-role loading when wiring the real flow. The current static UI opens the picker before the unchanged Microsoft sign-in call so the design can be reviewed.
3. Connect role confirmation to the application’s real active-role handling. `selectRoleUi` currently updates presentation only; it must not be treated as authorization.

The existing auth, access checks and API modules remain authoritative until that integration is implemented.
