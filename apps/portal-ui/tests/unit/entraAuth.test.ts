import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccountInfo, AuthenticationResult } from '@azure/msal-browser';
import { InteractionRequiredAuthError } from '@azure/msal-browser';
import { toUserInfo } from '../../src/shared/auth/entraUser';

const { msal, config } = vi.hoisted(() => ({
  msal: {
    initialize: vi.fn(),
    getActiveAccount: vi.fn(),
    setActiveAccount: vi.fn(),
    loginPopup: vi.fn(),
    acquireTokenSilent: vi.fn(),
    logoutRedirect: vi.fn(),
  },
  config: {
    clientId: 'client',
    tenantId: 'tenant',
    authority: 'https://login.microsoftonline.com/tenant',
    scopes: ['api://client/access_as_user'],
    graphScopes: ['https://graph.microsoft.com/User.Read'],
    redirectUri: 'http://localhost:5173/auth-redirect.html',
    postLogoutRedirectUri: 'http://localhost:5173/login',
    administratorRole: 'Administrator',
    financeApproverRole: 'FinanceApprover',
    requesterRole: 'Requester',
    requireAppRole: false,
  },
}));

vi.mock('../../src/shared/config/entraConfig', () => ({ entraConfig: config }));
vi.mock('@azure/msal-browser', async importOriginal => {
  const original = await importOriginal<typeof import('@azure/msal-browser')>();
  return { ...original, PublicClientApplication: vi.fn(function () { return msal; }) };
});

const account = {
  homeAccountId: 'home', localAccountId: 'object', tenantId: 'tenant',
  environment: 'login.microsoftonline.com', username: 'person@hruc.example', name: 'HRUC Person',
  idTokenClaims: { tid: 'tenant', oid: 'object' },
} as AccountInfo;

function tokenResult(roles: string[] = [], token = 'access-token'): AuthenticationResult {
  return {
    account, accessToken: token, expiresOn: new Date('2030-01-01'),
    idTokenClaims: { ...account.idTokenClaims, roles }, scopes: config.scopes,
  } as AuthenticationResult;
}

const graphProfile = {
  id: 'object', displayName: 'Full HRUC Name', mail: 'person@hruc.example',
  userPrincipalName: 'person@hruc.example', givenName: 'Full', surname: 'Name',
  department: 'Finance', jobTitle: 'Finance Officer', officeLocation: 'Harrow',
};

let auth: typeof import('../../src/shared/auth/entraAuth');
let session: typeof import('../../src/shared/auth/authSession');

beforeEach(async () => {
  vi.resetModules();
  vi.resetAllMocks();
  config.requireAppRole = false;
  config.administratorRole = 'Administrator';
  config.financeApproverRole = 'FinanceApprover';
  msal.initialize.mockResolvedValue(undefined);
  msal.getActiveAccount.mockReturnValue(null);
  msal.setActiveAccount.mockImplementation(value => msal.getActiveAccount.mockReturnValue(value));
  msal.loginPopup.mockResolvedValue(tokenResult());
  msal.acquireTokenSilent.mockImplementation(({ scopes }) => Promise.resolve(
    tokenResult([], scopes[0] === config.graphScopes[0] ? 'graph-token' : 'access-token'),
  ));
  msal.logoutRedirect.mockResolvedValue(undefined);
  vi.stubGlobal('localStorage', { removeItem: vi.fn() });
  vi.stubGlobal('fetch', vi.fn().mockImplementation(async input => new Response(JSON.stringify(
    String(input).includes('/users/detail') ? { success: true, data: [] } : graphProfile,
  ))));
  auth = await import('../../src/shared/auth/entraAuth');
  session = await import('../../src/shared/auth/authSession');
});

afterEach(() => { vi.unstubAllGlobals(); });

describe('Entra identity and roles', () => {
  it('uses the tenant/object ID rather than a shared demo user ID', () => {
    expect(toUserInfo(account, config)).toEqual({
      id: 'tenant:object', entraObjectId: 'object', name: 'HRUC Person',
      username: 'person@hruc.example', role: 'Requester', appRoles: [],
    });
    expect(toUserInfo({ ...account, idTokenClaims: { tid: 'tenant', oid: 'other' } }, config).id)
      .not.toBe(toUserInfo(account, config).id);
  });

  it('grants Administrator only for the configured app role', () => {
    const administrator = { ...account, idTokenClaims: { ...account.idTokenClaims, roles: ['Administrator', 'Requester'] } };
    expect(toUserInfo(administrator, config).role).toBe('Administrator');
    const directoryAdmin = { ...account, idTokenClaims: { ...account.idTokenClaims, roles: ['Global Administrator'] } };
    expect(toUserInfo(directoryAdmin, config).role).toBe('Requester');
    expect(toUserInfo(administrator, { ...config, administratorRole: 'HRUC.Admin' }).role).toBe('Requester');
  });

  it('requires a recognized role when configured', () => {
    config.requireAppRole = true;
    expect(() => toUserInfo(account, config)).toThrow('not authorized');
    const requester = { ...account, idTokenClaims: { ...account.idTokenClaims, roles: ['Requester'] } };
    expect(toUserInfo(requester, config).role).toBe('Requester');
  });

  it('maps Finance Approver app roles independently of the profile department', () => {
    const finance = { ...account, idTokenClaims: { ...account.idTokenClaims, roles: ['FinanceApprover', 'Requester'] } };
    expect(toUserInfo(finance, config).role).toBe('FinanceApprover');
    config.requireAppRole = true;
    expect(toUserInfo(finance, config).role).toBe('FinanceApprover');
    config.financeApproverRole = 'HRUC.Finance';
    expect(() => toUserInfo(finance, config)).not.toThrow(); // Explicit Requester still grants entry.
    expect(toUserInfo(finance, config).role).toBe('Requester');
    const customFinance = { ...account, idTokenClaims: { ...account.idTokenClaims, roles: ['HRUC.Finance'] } };
    expect(toUserInfo(customFinance, config).role).toBe('FinanceApprover');
    const adminFinance = { ...account, idTokenClaims: { ...account.idTokenClaims, roles: ['HRUC.Finance', 'Administrator'] } };
    expect(toUserInfo(adminFinance, config).role).toBe('Administrator');
  });

  it('rejects accounts from another tenant and missing identities', () => {
    expect(() => toUserInfo({ ...account, idTokenClaims: { tid: 'other' } }, config)).toThrow('HRUC organisation');
    expect(() => toUserInfo({ ...account, localAccountId: '', idTokenClaims: { tid: 'tenant' } }, config)).toThrow('user identity');
  });
});

describe('database profile routing', () => {
  it.each(['login', 'restore'])('loads database identity through the proxy after %s', async flow => {
    const rows = [{ userId: 42, roleId: 9, roleCode: 'STAFFING_FINANCE_BUSINESS_PARTNER', roleName: 'FinanceApprover' }];
    vi.mocked(fetch).mockImplementation(async input => new Response(JSON.stringify(
      String(input).includes('/users/detail') ? { success: true, data: rows } : graphProfile,
    )));
    if (flow === 'restore') {
      msal.getActiveAccount.mockReturnValue(account);
      await auth.restoreSession();
    } else {
      await auth.loginWithEntra();
    }
    expect(fetch).toHaveBeenCalledWith('/api/users/detail', expect.objectContaining({
      headers: expect.objectContaining({ 'X-User-Email': 'person@hruc.example', Authorization: 'Bearer access-token' }),
    }));
    expect(session.getAuthSession()?.user).toMatchObject({
      dbUserId: 42, dbRoles: rows, role: 'FinanceApprover',
    });
  });

  it.each([401, 403, 500])('shows HTTP %i profile errors instead of establishing a fallback application session', async status => {
    vi.mocked(fetch).mockImplementation(async input => String(input).includes('/users/detail')
      ? new Response(JSON.stringify({ message: 'Profile access failed' }), { status })
      : new Response(JSON.stringify(graphProfile)));
    await expect(auth.loginWithEntra()).rejects.toThrow(status === 401 ? 'Please sign in again' : 'Profile access failed');
    expect(session.getAuthSession()).toBeNull();
    expect(auth.getSignInState().error).toContain(status === 401 ? 'Please sign in again' : 'Profile access failed');
    expect(vi.mocked(fetch).mock.calls.filter(([input]) => String(input).includes('/users/detail'))).toHaveLength(1);
    expect(msal.loginPopup).toHaveBeenCalledOnce();
  });
});

describe('MSAL session lifecycle', () => {
  it('shares a pending login and keeps its state across subscriber remounts', async () => {
    let resolve!: (result: AuthenticationResult) => void;
    msal.loginPopup.mockReturnValue(new Promise<AuthenticationResult>(done => { resolve = done; }));
    const first = auth.loginWithEntra();
    expect(auth.loginWithEntra()).toBe(first);
    await vi.waitFor(() => expect(msal.loginPopup).toHaveBeenCalledTimes(1));
    expect(auth.getSignInState()).toEqual({ phase: 'popup', canRetry: true, error: null });
    const unmount = auth.subscribeSignIn(vi.fn());
    unmount();
    const remounted = vi.fn();
    const unsubscribe = auth.subscribeSignIn(remounted);
    expect(auth.getSignInState().phase).toBe('popup');
    expect(auth.loginWithEntra()).toBe(first);
    expect(await auth.restoreSession()).toBeNull();
    expect(msal.acquireTokenSilent).not.toHaveBeenCalled();
    resolve(tokenResult());
    await first;
    expect(remounted).toHaveBeenCalled();
    expect(auth.getSignInState()).toEqual({ phase: 'idle', canRetry: false, error: null });
    expect(msal.loginPopup).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('offers explicit recovery for a stale interaction without automatically retrying', async () => {
    const blocked = Object.assign(new Error('pending'), { errorCode: 'interaction_in_progress' });
    msal.loginPopup.mockRejectedValueOnce(blocked);
    await expect(auth.loginWithEntra()).rejects.toBe(blocked);
    expect(msal.loginPopup).toHaveBeenCalledTimes(1);
    expect(auth.getSignInState()).toMatchObject({ phase: 'idle', canRetry: true });
    expect(auth.getSignInState().error).toContain('previous sign-in attempt');
    expect(msal.loginPopup.mock.calls[0][0]).not.toHaveProperty('overrideInteractionInProgress');
    await auth.loginWithEntra({ retry: true });
    expect(msal.loginPopup).toHaveBeenLastCalledWith({
      scopes: config.scopes, extraScopesToConsent: config.graphScopes,
      overrideInteractionInProgress: true,
    });
    expect(session.getAuthSession()?.token).toBe('access-token');
    expect(auth.getSignInState()).toEqual({ phase: 'idle', canRetry: false, error: null });
  });

  it('does not let a cancelled popup clear the retry state or start overlapping retries', async () => {
    let rejectOld!: (error: Error) => void;
    let resolveRetry!: (result: AuthenticationResult) => void;
    msal.loginPopup
      .mockReturnValueOnce(new Promise<AuthenticationResult>((_, reject) => { rejectOld = reject; }))
      .mockReturnValueOnce(new Promise<AuthenticationResult>(resolve => { resolveRetry = resolve; }));
    const old = auth.loginWithEntra();
    await vi.waitFor(() => expect(msal.loginPopup).toHaveBeenCalledTimes(1));
    const retry = auth.loginWithEntra({ retry: true });
    // Duplicate clicks during retry initialization share the new attempt.
    expect(auth.loginWithEntra({ retry: true })).toBe(retry);
    await vi.waitFor(() => expect(msal.loginPopup).toHaveBeenCalledTimes(2));
    rejectOld(Object.assign(new Error('cancelled'), { errorCode: 'interaction_in_progress_cancelled' }));
    await old;
    expect(auth.getSignInState()).toEqual({ phase: 'popup', canRetry: true, error: null });
    expect(auth.loginWithEntra()).toBe(retry);
    resolveRetry(tokenResult([], 'retry-token'));
    await retry;
    expect(session.getAuthSession()?.token).toBe('retry-token');
    expect(auth.getSignInState().phase).toBe('idle');
  });

  it('ignores a superseded popup result that arrives after the retry succeeds', async () => {
    let resolveOld!: (result: AuthenticationResult) => void;
    msal.loginPopup.mockReturnValueOnce(new Promise<AuthenticationResult>(resolve => { resolveOld = resolve; }));
    const old = auth.loginWithEntra();
    await vi.waitFor(() => expect(msal.loginPopup).toHaveBeenCalledTimes(1));
    await auth.loginWithEntra({ retry: true });
    const current = session.getAuthSession();
    resolveOld(tokenResult([], 'old-token'));
    await old;
    expect(session.getAuthSession()).toBe(current);
    expect(msal.acquireTokenSilent).toHaveBeenCalledTimes(1);
    expect(auth.getSignInState()).toEqual({ phase: 'idle', canRetry: false, error: null });
  });

  it('keeps login guarded until database profile loading completes', async () => {
    let resolveDb!: (response: Response) => void;
    vi.mocked(fetch).mockImplementation(async input => String(input).includes('/users/detail')
      ? new Promise<Response>(resolve => { resolveDb = resolve; })
      : new Response(JSON.stringify(graphProfile)));
    const pending = auth.loginWithEntra();
    await vi.waitFor(() => {
      expect(auth.getSignInState().phase).toBe('profile');
      expect(session.getAuthSession()?.user.dbRoles).toBeUndefined();
    });
    expect(auth.getSignInState().canRetry).toBe(false);
    expect(auth.loginWithEntra()).toBe(pending);
    expect(auth.loginWithEntra({ retry: true })).toBe(pending);
    resolveDb(new Response(JSON.stringify({ success: true, data: [] })));
    await pending;
    expect(msal.loginPopup).toHaveBeenCalledTimes(1);
    expect(session.getAuthSession()?.user.dbRoles).toEqual([]);
    expect(auth.getSignInState().phase).toBe('idle');
  });

  it('clears pending UI state on invalidation and ignores the old popup failure', async () => {
    let rejectOld!: (error: Error) => void;
    msal.loginPopup.mockReturnValueOnce(new Promise<AuthenticationResult>((_, reject) => { rejectOld = reject; }));
    const pending = auth.loginWithEntra();
    await vi.waitFor(() => expect(auth.getSignInState().phase).toBe('popup'));
    auth.invalidateSession();
    rejectOld(new Error('old failure'));
    await pending;
    expect(session.getAuthSession()).toBeNull();
    expect(auth.getSignInState()).toEqual({ phase: 'idle', canRetry: false, error: null });
  });

  it('allows another attempt after initialization fails', async () => {
    msal.initialize.mockRejectedValueOnce(new Error('initialization failed'));
    await expect(auth.loginWithEntra()).rejects.toThrow('initialization failed');
    expect(auth.getSignInState().phase).toBe('idle');
    await auth.loginWithEntra();
    expect(msal.initialize).toHaveBeenCalledTimes(2);
    expect(msal.loginPopup).toHaveBeenCalledTimes(1);
    expect(auth.getSignInState().error).toBeNull();
  });

  it('requests the supplied API scope and exposes the signed-in account', async () => {
    msal.loginPopup.mockResolvedValue(tokenResult(['Administrator']));
    await auth.loginWithEntra();
    expect(msal.loginPopup).toHaveBeenCalledWith({ scopes: config.scopes, extraScopesToConsent: config.graphScopes });
    expect(session.getAuthSession()?.user.role).toBe('Administrator');
    expect(session.getAuthSession()?.token).toBe('access-token');
  });

  it('shares initialization and restoration and ignores old demo storage', async () => {
    msal.getActiveAccount.mockReturnValue(account);
    const first = auth.restoreSession();
    expect(auth.restoreSession()).toBe(first);
    await first;
    expect(msal.initialize).toHaveBeenCalledTimes(1);
    expect(msal.acquireTokenSilent).toHaveBeenCalledTimes(2);
    expect(localStorage.removeItem).toHaveBeenCalledWith('hruc_token');
    expect(localStorage.removeItem).toHaveBeenCalledWith('hruc_user');
    expect(session.getAuthSession()?.user.id).toBe('tenant:object');
    expect(session.getAuthSession()?.user.department).toBe('Finance');
  });

  it('stays signed out when no active MSAL account exists', async () => {
    expect(await auth.restoreSession()).toBeNull();
    expect(msal.acquireTokenSilent).not.toHaveBeenCalled();
    expect(session.getAuthSession()).toBeNull();
  });

  it('renews the API token silently while preserving the established profile and roles', async () => {
    await auth.loginWithEntra();
    msal.acquireTokenSilent.mockResolvedValue(tokenResult(['Administrator'], 'renewed-token'));
    expect(await auth.getAccessToken()).toBe('renewed-token');
    expect(msal.acquireTokenSilent).toHaveBeenCalledWith({ scopes: config.scopes, account });
    expect(session.getAuthSession()?.user.role).toBe('Requester');
    expect(session.getAuthSession()?.user.department).toBe('Finance');
    expect(session.getAuthSession()?.user.name).toBe('Full HRUC Name');
    expect(session.getAuthSession()?.user.appRoles).toEqual([]);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(msal.loginPopup).toHaveBeenCalledTimes(1);
  });

  it('returns to signed-out state if restoration requires interaction', async () => {
    msal.getActiveAccount.mockReturnValue(account);
    msal.acquireTokenSilent.mockRejectedValue(new InteractionRequiredAuthError('interaction_required'));
    expect(await auth.restoreSession()).toBeNull();
    expect(session.getAuthSession()).toBeNull();
    expect(msal.getActiveAccount()).toBeNull();
    expect(msal.loginPopup).not.toHaveBeenCalled();
  });

  it('ends an expired session without opening an API-request popup', async () => {
    await auth.loginWithEntra();
    msal.acquireTokenSilent.mockRejectedValue(new InteractionRequiredAuthError('interaction_required'));
    await expect(auth.getAccessToken()).rejects.toBeInstanceOf(InteractionRequiredAuthError);
    expect(session.getAuthSession()).toBeNull();
    expect(msal.loginPopup).toHaveBeenCalledTimes(1);
  });

  it('rejects unauthorized users and empty access tokens', async () => {
    config.requireAppRole = true;
    await expect(auth.loginWithEntra()).rejects.toThrow('not authorized');
    expect(session.getAuthSession()).toBeNull();
    config.requireAppRole = false;
    msal.loginPopup.mockResolvedValue(tokenResult([], ''));
    await expect(auth.loginWithEntra()).rejects.toThrow('access token');
    expect(session.getAuthSession()).toBeNull();
  });

  it('clears local state and initiates Microsoft sign-out with the selected account', async () => {
    await auth.loginWithEntra();
    await auth.logoutFromEntra();
    expect(session.getAuthSession()).toBeNull();
    expect(msal.getActiveAccount()).toBeNull();
    expect(msal.logoutRedirect).toHaveBeenCalledWith({ account, postLogoutRedirectUri: config.postLogoutRedirectUri });
  });

  it('cannot resurrect an invalidated session from a pending token request', async () => {
    await auth.loginWithEntra();
    let resolve!: (result: AuthenticationResult) => void;
    msal.acquireTokenSilent.mockClear();
    msal.acquireTokenSilent.mockReturnValue(new Promise<AuthenticationResult>(done => { resolve = done; }));
    const pending = auth.getAccessToken();
    await vi.waitFor(() => expect(msal.acquireTokenSilent).toHaveBeenCalled());
    auth.invalidateSession();
    resolve(tokenResult());
    await expect(pending).rejects.toThrow('session has ended');
    expect(session.getAuthSession()).toBeNull();
  });

  it('keeps cancelled sign-in signed out and provides retry guidance', async () => {
    const cancelled = Object.assign(new Error('cancelled'), { errorCode: 'user_cancelled' });
    msal.loginPopup.mockRejectedValue(cancelled);
    await expect(auth.loginWithEntra()).rejects.toBe(cancelled);
    expect(session.getAuthSession()).toBeNull();
    expect(auth.getAuthErrorMessage(cancelled)).toContain('cancelled');
    expect(auth.getAuthErrorMessage({ errorCode: 'popup_window_error' })).toContain('allow popups');
  });

  it('loads reusable profile fields with a separate Graph token', async () => {
    msal.loginPopup.mockResolvedValue(tokenResult(['Administrator']));
    await auth.loginWithEntra();
    expect(msal.acquireTokenSilent).toHaveBeenCalledWith({ scopes: config.graphScopes, account });
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/me?$select='), expect.objectContaining({
      headers: { Authorization: 'Bearer graph-token' },
    }));
    expect(session.getAuthSession()?.token).toBe('access-token');
    expect(session.getAuthSession()?.user).toMatchObject({
      name: 'Full HRUC Name', department: 'Finance', jobTitle: 'Finance Officer',
      email: 'person@hruc.example', officeLocation: 'Harrow', givenName: 'Full', surname: 'Name',
      userPrincipalName: 'person@hruc.example', role: 'Administrator', appRoles: ['Administrator'],
    });
    expect(session.getAuthSession()?.profileError).toBeNull();
  });

  it('keeps authentication and exposes a profile error when Graph consent is missing', async () => {
    msal.acquireTokenSilent.mockRejectedValue(new InteractionRequiredAuthError('consent_required'));
    await auth.loginWithEntra();
    expect(session.getAuthSession()?.token).toBe('access-token');
    expect(session.getAuthSession()?.user.name).toBe('HRUC Person');
    expect(session.getAuthSession()?.profileError).toContain('User.Read consent');
    expect(fetch).toHaveBeenCalledWith('/api/users/detail', expect.objectContaining({
      headers: expect.objectContaining({ 'X-User-Email': 'person@hruc.example', Authorization: 'Bearer access-token' }),
    }));
    expect(fetch).not.toHaveBeenCalledWith(expect.stringContaining('/me?'), expect.anything());
    // Renewing the API token must not erase the profile error or request Graph again.
    msal.acquireTokenSilent.mockResolvedValue(tokenResult());
    await auth.getAccessToken();
    expect(session.getAuthSession()?.profileError).toContain('User.Read consent');
  });

  it('keeps authentication if the Graph profile request fails', async () => {
    vi.mocked(fetch).mockImplementation(async input => String(input).includes('/users/detail')
      ? new Response(JSON.stringify({ success: true, data: [] }))
      : new Response('{}', { status: 403 }));
    await auth.loginWithEntra();
    expect(session.getAuthSession()?.user.id).toBe('tenant:object');
    expect(session.getAuthSession()?.profileError).toContain('(403)');
  });

  it('rejects profile data for a different identity without changing app authorization', async () => {
    vi.mocked(fetch).mockImplementation(async input => new Response(JSON.stringify(
      String(input).includes('/users/detail') ? { success: true, data: [] } : { ...graphProfile, id: 'someone-else' },
    )));
    await auth.loginWithEntra();
    expect(session.getAuthSession()?.user.department).toBeUndefined();
    expect(session.getAuthSession()?.user.role).toBe('Requester');
    expect(session.getAuthSession()?.profileError).toContain('different user');
  });

  it('does not leak profile fields when a different user signs in', async () => {
    await auth.loginWithEntra();
    const other = { ...account, localAccountId: 'other', idTokenClaims: { tid: 'tenant', oid: 'other' } };
    msal.loginPopup.mockResolvedValue({ ...tokenResult(), account: other, idTokenClaims: other.idTokenClaims });
    vi.mocked(fetch).mockImplementation(async input => new Response(JSON.stringify(
      String(input).includes('/users/detail') ? { success: true, data: [] } : { id: 'other' },
    )));
    await auth.loginWithEntra();
    expect(session.getAuthSession()?.user.id).toBe('tenant:other');
    expect(session.getAuthSession()?.user.department).toBeNull();
    expect(session.getAuthSession()?.user.name).toBe('HRUC Person');
  });

  it('does not publish a profile that arrives after the session is invalidated', async () => {
    let resolve!: (response: Response) => void;
    vi.mocked(fetch).mockReturnValue(new Promise<Response>(done => { resolve = done; }));
    const pending = auth.loginWithEntra();
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    auth.invalidateSession();
    resolve(new Response(JSON.stringify(graphProfile)));
    await pending;
    expect(session.getAuthSession()).toBeNull();
  });
});
