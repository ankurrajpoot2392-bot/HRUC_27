import React, { createContext, useCallback, useEffect, useSyncExternalStore, useState } from 'react';
import type { UserInfo } from '../types';
import { getAuthSession, subscribeAuthSession } from './authSession';
import { getAuthErrorMessage, getSignInState, subscribeSignIn, loginWithEntra, logoutFromEntra, restoreSession } from './entraAuth';
import type { SignInOptions } from './entraAuth';

interface AuthContextValue {
  user: UserInfo | null;
  token: string | null;
  isLoading: boolean;
  isSigningIn: boolean;
  canRetrySignIn: boolean;
  error: string | null;
  profileError: string | null;
  login: (options?: SignInOptions) => Promise<void>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  isFinanceApprover: boolean;
  isRequester: boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const session = useSyncExternalStore(subscribeAuthSession, getAuthSession);
  const signIn = useSyncExternalStore(subscribeSignIn, getSignInState);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    restoreSession()
      .catch(err => { if (!cancelled) setError(getAuthErrorMessage(err)); })
      .finally(() => { if (!cancelled) setIsLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (options?: SignInOptions) => {
    setError(null);
    await loginWithEntra(options);
  }, []);

  const logout = useCallback(async () => {
    setError(null);
    try {
      await logoutFromEntra();
    } catch (err) {
      setError('Signed out of HRUC, but Microsoft sign-out could not complete. ' + getAuthErrorMessage(err));
    }
  }, []);

  const user = session?.user ?? null;
  return (
    <AuthContext.Provider value={{
      user,
      token: session?.token ?? null,
      isLoading,
      isSigningIn: signIn.phase !== 'idle',
      canRetrySignIn: signIn.canRetry,
      error: signIn.error ?? error,
      profileError: session?.profileError ?? null,
      login,
      logout,
      isAdmin: user?.activeRoleCode
  ? ['ADMINISTRATOR', 'SUPER ADMINISTRATOR'].includes(user.activeRoleCode)
  : user?.role === 'Administrator' ||
    user?.dbRoles?.some(r => r.roleCode === 'ADMINISTRATOR') === true,

isFinanceApprover: user?.activeRoleCode
  ? user.activeRoleCode === 'STAFFING_FINANCE_BUSINESS_PARTNER'
  : user?.role === 'FinanceApprover' ||
    user?.dbRoles?.some(r => r.roleCode === 'STAFFING_FINANCE_BUSINESS_PARTNER') === true,

isRequester: user?.activeRoleCode
  ? ['STAFFING_REQUESTER', 'POD_REQUESTER'].includes(user.activeRoleCode)
  : user?.role === 'Requester' ||
    user?.dbRoles?.some(r => r.roleCode === 'STAFFING_REQUESTER') === true,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
