import type { LoginResponse } from '../types';

// A projection of the MSAL session for React and the current mock adapters.
// Tokens remain in MSAL's cache; this module never persists a second copy.
let session: LoginResponse | null = null;

const ACTIVE_ROLE_KEY = 'hruc_active_role';

const listeners = new Set<() => void>();

export function getSavedActiveRole(): string | null {
  return sessionStorage.getItem(ACTIVE_ROLE_KEY);
}

export function clearSavedActiveRole(): void {
  sessionStorage.removeItem(ACTIVE_ROLE_KEY);
}

export function getAuthSession(): LoginResponse | null {
  return session;
}

export function setAuthSession(value: LoginResponse | null): void {
  session = value;
  listeners.forEach(listener => listener());
}

export function activateAuthRole(roleCode: string): LoginResponse | null {
  const current = getAuthSession();

  if (!current) return null;

  const assignedRole = current.user.dbRoles?.find(
    role => role.roleCode === roleCode
  );

  // A user cannot activate a role that isn't assigned.
  if (!assignedRole) return null;

  const roleMap: Record<string, LoginResponse['user']['role']> = {
    STAFFING_REQUESTER: 'Requester',
    STAFFING_CROSSDEPT_REQUESTER: 'Requester',
    POD_REQUESTER: 'PodRequester',
    STAFFING_FINANCE_BUSINESS_PARTNER: 'FinanceApprover',
    POD_VIEWER: 'PodViewer',
    ADMINISTRATOR: 'Administrator',
  };

  const mappedRole = roleMap[roleCode];

  if (!mappedRole) return null;

  const updatedSession: LoginResponse = {
    ...current,
    user: {
      ...current.user,
      role: mappedRole,
      activeRoleCode: roleCode,
    },
  };

  // Save selected role for browser refresh.
  sessionStorage.setItem(ACTIVE_ROLE_KEY, roleCode);

  setAuthSession(updatedSession);

  return updatedSession;
}

export function subscribeAuthSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
