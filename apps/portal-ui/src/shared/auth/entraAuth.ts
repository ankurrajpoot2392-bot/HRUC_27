import { InteractionRequiredAuthError, PublicClientApplication } from '@azure/msal-browser';
import type { AccountInfo, AuthenticationResult } from '@azure/msal-browser';
import { entraConfig } from '../config/entraConfig';
import type { EntraUserProfile, LoginResponse } from '../types';
import { getAuthSession, setAuthSession,  activateAuthRole, getSavedActiveRole,  clearSavedActiveRole, } from './authSession';
import { toUserInfo } from './entraUser';
import { getEntraUserProfile } from './entraProfile';
import { fetchUserDetail, mapDbRole } from '../../api/userApi';

const msal = new PublicClientApplication({
  auth: {
    clientId: entraConfig.clientId,
    authority: entraConfig.authority,
    redirectUri: entraConfig.redirectUri,
    postLogoutRedirectUri: entraConfig.postLogoutRedirectUri,
  },
  cache: { cacheLocation: 'sessionStorage' },
  system: {
    // Allow time to complete Microsoft sign-in, account selection and MFA.
    popupBridgeTimeout: 5 * 60 * 1000,
  },
});

let initialization: Promise<void> | undefined;
let restoration: Promise<LoginResponse | null> | undefined;
let sessionVersion = 0;
let signIn: Promise<void> | undefined;

const CROSS_TAB_LOGOUT_KEY = 'hruc_cross_tab_logout';

function broadcastLogout(): void {
  try {
    localStorage.setItem(CROSS_TAB_LOGOUT_KEY, Date.now().toString());
  } catch {
    // Ignore storage errors.
  }
}

function hasCrossTabLogout(): boolean {
  try {
    return localStorage.getItem(CROSS_TAB_LOGOUT_KEY) !== null;
  } catch {
    return false;
  }
}

// Notify other tabs when this tab signs out.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key === CROSS_TAB_LOGOUT_KEY && event.newValue !== null) {
      invalidateSession(false);
    }
  });
}

export interface SignInOptions {
  /** Only set after the user explicitly clicks Sign in again to replace a pending attempt. */
  retry?: boolean;
}

interface SignInState {
  phase: 'idle' | 'starting' | 'popup' | 'profile';
  canRetry: boolean;
  error: string | null;
}

let signInState: SignInState = { phase: 'idle', canRetry: false, error: null };
const signInListeners = new Set<() => void>();

export function getSignInState(): SignInState {
  return signInState;
}

export function subscribeSignIn(listener: () => void): () => void {
  signInListeners.add(listener);
  return () => { signInListeners.delete(listener); };
}

function setSignInState(state: SignInState): void {
  signInState = state;
  signInListeners.forEach(listener => listener());
}

function initialize(): Promise<void> {
  initialization ??= msal.initialize().catch(error => {
    initialization = undefined;
    throw error;
  });
  return initialization;
}

function acceptResult(result: AuthenticationResult, profile?: EntraUserProfile, profileError?: string | null): LoginResponse {
  if (!result.account || !result.accessToken) {
    throw new Error('Microsoft did not return an access token. Please sign in again.');
  }

  const mappedUser = toUserInfo({ ...result.account, idTokenClaims: result.idTokenClaims as AccountInfo['idTokenClaims'] }, entraConfig);
  const current = getAuthSession();
  const previous = current?.user.id === mappedUser.id ? current : null;

  const user = {
    ...previous?.user,
    ...profile,
    ...mappedUser,
    name: profile ? profile.displayName || mappedUser.name : previous?.user.displayName || mappedUser.name,
  };

  const session = {
    user,
    token: result.accessToken,
    expiresAt: result.expiresOn?.toISOString() || '',
    profileError: profileError === undefined ? previous?.profileError ?? null : profileError,
  };

  msal.setActiveAccount(result.account);
  setAuthSession(session);
  return session;
}

/**
 * Fetches DB user detail (roles, display name, userId) and merges it into the current session.
 * Non-fatal — if the DB call fails the user keeps their Entra-determined role.
 * Returns the updated session.
 */
async function applyDbProfile(session: LoginResponse, version: number): Promise<LoginResponse> {
  // Bail out before the async DB call if this sign-in was superseded.
  if (version !== sessionVersion) return session;

  const email = session.user.email ?? session.user.username ?? '';

  // Fetch is non-fatal: on any error keep dbRoles as [] so callers know the check finished.
  let dbRoles: import('../types').UserDetailRow[] = [];
  try {
    dbRoles = await fetchUserDetail(email);
  } catch {
    // network / parse error — fall back to Entra role
  }

  // Re-check after the async fetch in case a concurrent sign-in or logout happened.
  if (version !== sessionVersion) return session;

  // Map the first recognised DB role (by roleCode) to the app's role value.
  const dbRole = dbRoles.reduce<LoginResponse['user']['role'] | null>((found, row) => {
    if (found) return found;
    return mapDbRole(row);
  }, null);

  // Always write dbRoles (even []) so LoginPage knows the DB profile check has completed.
  const updatedUser = {
    ...session.user,
    dbUserId: dbRoles[0]?.userId,
    dbRoles,
    ...(dbRole ? { role: dbRole } : {}),
  };

 const updatedSession = { ...session, user: updatedUser };
setAuthSession(updatedSession);

const savedRole = getSavedActiveRole();

const selectedRole =
  dbRoles.find(role => role.roleCode === savedRole) ??
  dbRoles[0];

if (selectedRole) {
  return activateAuthRole(selectedRole.roleCode) ?? updatedSession;
}

return updatedSession;
}

async function completeSignIn(
  result: AuthenticationResult,
  version: number,
  isInteractiveLogin = false
): Promise<LoginResponse | null> {
  if (!result.account || !result.accessToken) {
    throw new Error('Microsoft did not return an access token. Please sign in again.');
  }

  // Validate the tenant and authorization before fetching optional profile data.
  const user = toUserInfo({ ...result.account, idTokenClaims: result.idTokenClaims as AccountInfo['idTokenClaims'] }, entraConfig);

  let profile: EntraUserProfile | undefined;
  let profileError: string | null = null;

  try {
    const graphResult = await msal.acquireTokenSilent({ scopes: entraConfig.graphScopes, account: result.account });
    if (version !== sessionVersion) return null;

    if (!graphResult.accessToken) throw new Error('Microsoft did not return a Graph profile access token.');

    const fetched = await getEntraUserProfile(graphResult.accessToken);
    if (fetched.entraObjectId !== user.entraObjectId) {
      throw new Error('Microsoft Graph returned a profile for a different user.');
    }

    profile = fetched;
  } catch (error) {
    profileError = error instanceof InteractionRequiredAuthError
      ? 'Your profile needs Microsoft Graph User.Read consent. Please sign out and sign in again, or contact the administrator.'
      : error instanceof Error ? error.message : 'Your Microsoft profile could not be loaded.';
  }

  if (version !== sessionVersion) return null;

  // Clear the logout marker only after a new interactive login succeeds.
  if (isInteractiveLogin) {
    try {
      localStorage.removeItem(CROSS_TAB_LOGOUT_KEY);
    } catch {
      // Ignore storage errors.
    }
  }

  const session = acceptResult(result, profile, profileError);

  // Enrich the session with DB roles (role override + dbUserId).
  // applyDbProfile handles its own errors and always writes dbRoles to the session.
  return await applyDbProfile(session, version);
}

export function invalidateSession(broadcast = true): void {
  sessionVersion++;
  clearSavedActiveRole();

  if (broadcast) {
    broadcastLogout();
  }

  signIn = undefined;
  setSignInState({ phase: 'idle', canRetry: false, error: null });
  msal.setActiveAccount(null);
  setAuthSession(null);
}

export function restoreSession(): Promise<LoginResponse | null> {
  // Do not restore a session if another tab has already logged out.
  if (hasCrossTabLogout()) {
    invalidateSession(false);
    return Promise.resolve(null);
  }

  // A remounted provider must not restore an older account over a pending login.
  if (signIn) return Promise.resolve(null);

  // Sharing the promise avoids duplicate initialization/refresh in React StrictMode.
  restoration ??= (async () => {
    localStorage.removeItem('hruc_token');
    localStorage.removeItem('hruc_user');

    const version = sessionVersion;
    await initialize();

    const account = msal.getActiveAccount();
    if (!account || version !== sessionVersion) return null;

    try {
      const result = await msal.acquireTokenSilent({ scopes: entraConfig.scopes, account });
      if (version !== sessionVersion) return null;

      return await completeSignIn(result, version);
    } catch (error) {
      if (version !== sessionVersion) return null;

      invalidateSession();

      if (error instanceof InteractionRequiredAuthError) return null;
      throw error;
    }
  })().finally(() => {
    restoration = undefined;
  });

  return restoration;
}

export function loginWithEntra(options: SignInOptions = {}): Promise<void> {
  // Normal submissions share the entire login/profile operation. A retry can
  // replace a popup wait, but must not interrupt initialization or profile loading.
  if (signIn && (!options.retry || signInState.phase !== 'popup')) return signIn;

  const version = ++sessionVersion;
  setSignInState({ phase: 'starting', canRetry: false, error: null });

  let completingProfile = false;

  const pending = (async () => {
    await initialize();
    if (version !== sessionVersion) return;

    const popup = msal.loginPopup({
      scopes: entraConfig.scopes,
      extraScopesToConsent: entraConfig.graphScopes,
      ...(options.retry ? { overrideInteractionInProgress: true } : {}),
    });

    // MSAL v5 cannot reliably detect a manually closed popup. Keep an explicit
    // recovery action available while waiting for the redirect bridge response.
    setSignInState({ phase: 'popup', canRetry: true, error: null });

    const result = await popup;
    if (version !== sessionVersion) return;

    completingProfile = true;
    setSignInState({ phase: 'profile', canRetry: false, error: null });

    await completeSignIn(result, version, true);
  })().catch(error => {
    // Cancellation or a late result from a superseded attempt belongs to that
    // attempt, not to the retry or a session that has since been signed out.
    if (version !== sessionVersion) return;

    if (completingProfile) invalidateSession();

    const code = getAuthErrorCode(error);

    setSignInState({
      phase: 'idle',
      canRetry: ['interaction_in_progress', 'interaction_in_progress_cancelled', 'user_cancelled', 'timed_out'].includes(code),
      error: getAuthErrorMessage(error),
    });

    throw error;
  }).finally(() => {
    if (signIn !== pending) return;

    signIn = undefined;
    setSignInState({ ...signInState, phase: 'idle', canRetry: signInState.error ? signInState.canRetry : false });
  });

  signIn = pending;
  return pending;
}

export async function getAccessToken(): Promise<string> {
  await initialize();

  const account = msal.getActiveAccount();
  if (!account || !getAuthSession()) {
    throw new Error('Please sign in before calling the API.');
  }

  const version = sessionVersion;

  try {
    // MSAL renews expired tokens; API requests never open unsolicited popups.
    const result = await msal.acquireTokenSilent({ scopes: entraConfig.scopes, account });

    if (version !== sessionVersion) {
      throw new Error('The sign-in session has ended.');
    }

    if (!result.accessToken) {
      throw new Error('Microsoft did not return an access token.');
    }

    // Update only the token — avoid re-running toUserInfo, which can throw when
    // acquireTokenSilent doesn't return idTokenClaims (normal for API scope refreshes).
    const current = getAuthSession();

    if (current && version === sessionVersion) {
      setAuthSession({ ...current, token: result.accessToken, expiresAt: result.expiresOn?.toISOString() ?? '' });
    }

    return result.accessToken;
  } catch (error) {
    // Only clear the session when the user genuinely needs to re-authenticate.
    // Network errors and other transient failures must not log the user out.
    if (version === sessionVersion && error instanceof InteractionRequiredAuthError) {
      invalidateSession();
    }

    throw error;
  }
}

export async function logoutFromEntra(): Promise<void> {
  const account = msal.getActiveAccount();

  // This also broadcasts the logout to other open tabs.
  invalidateSession();

  await initialize();

  await msal.logoutRedirect({
    account,
    postLogoutRedirectUri: entraConfig.postLogoutRedirectUri,
  });
}

function getAuthErrorCode(error: unknown): string {
  return error && typeof error === 'object' && 'errorCode' in error && typeof error.errorCode === 'string'
    ? error.errorCode : '';
}

export function getAuthErrorMessage(error: unknown): string {
  const code = getAuthErrorCode(error);

  if (code === 'user_cancelled') return 'Sign-in was cancelled. Please try again.';

  if (code === 'popup_window_error' || code === 'empty_window_error') {
    return 'Please allow popups for this site and try signing in again.';
  }

  if (code === 'interaction_in_progress') {
    return 'A previous sign-in attempt is still pending. Complete it, or close its window and select Sign in with Microsoft again.';
  }

  if (code === 'interaction_in_progress_cancelled') {
    return 'The previous sign-in attempt was cancelled. Select Sign in with Microsoft again.';
  }

  if (code === 'timed_out') {
    return 'Microsoft sign-in did not finish in time. Close any remaining sign-in window and select Sign in with Microsoft again.';
  }

  if (error instanceof InteractionRequiredAuthError) {
    return 'Your session has expired. Please sign in again.';
  }

  return error instanceof Error ? error.message : 'Microsoft sign-in failed. Please try again.';
}

