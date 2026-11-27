import { useSyncExternalStore } from 'react';

export interface RoleOption {
  id: string;
  label: string;
}

// Static UI examples. The API integration can supply the signed-in user's roles
// through setRoleUiOptions. This store never changes AuthContext or permissions.
// Role options are populated from the authenticated user's DB roles.
export const DEMO_ROLE_OPTIONS: readonly RoleOption[] = [];

interface RoleUiState {
  roles: readonly RoleOption[];
  selectedRoleId: string | null;
}

const initialState: RoleUiState = {
  roles: [],
  selectedRoleId: null,
};
let state = initialState;
const listeners = new Set<() => void>();
const getSnapshot = () => state;
const getServerSnapshot = () => initialState;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function update(next: RoleUiState) {
  state = next;
  listeners.forEach(listener => listener());
}

export function setRoleUiOptions(options: readonly RoleOption[]) {
  const roles = options.filter((role, index) =>
    role.id && role.label && options.findIndex(item => item.id === role.id) === index,
  ).map(role => ({ ...role }));
  update({
    roles,
    selectedRoleId: roles.some(role => role.id === state.selectedRoleId) ? state.selectedRoleId : null,
  });
}

export function selectRoleUi(roleId: string) {
  if (!state.roles.some(role => role.id === roleId) || roleId === state.selectedRoleId) return;
  update({ ...state, selectedRoleId: roleId });
}

export function clearRoleUiSelection() {
  if (state.selectedRoleId !== null) update({ ...state, selectedRoleId: null });
}

export function useRoleUi() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return {
    ...snapshot,
    selectedRole: snapshot.roles.find(role => role.id === snapshot.selectedRoleId) ?? null,
    selectRole: selectRoleUi,
    clearSelection: clearRoleUiSelection,
  };
}
