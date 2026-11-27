import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';
import type { UserRole } from '../types';
import { getStaffingAccess } from '../../use-cases/staffing-request/staffingAccess';
import { hasAdministratorRole } from './adminAccess';
 
const NotRegisteredScreen: React.FC<{ onSignOut: () => void }> = ({ onSignOut }) => (
  <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-[#f8f6fb] px-6 text-center">
    <div className="flex size-16 items-center justify-center rounded-full bg-[#ede6f6]">
      <svg className="size-8 text-[#5b2c91]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v5" strokeLinecap="round" />
        <circle cx="12" cy="16.5" r=".8" fill="currentColor" stroke="none" />
      </svg>
    </div>
 
    <div>
      <h1 className="m-0 text-xl font-bold text-[#1a1a2e]" style={{ fontFamily: 'Inter, sans-serif' }}>
        Account not set up
      </h1>
      <p className="mx-auto mt-2 mb-1 max-w-sm text-sm leading-relaxed text-[#555]" style={{ fontFamily: 'Inter, sans-serif' }}>
        Your Microsoft account has been verified, but it is not yet registered in the HRUC portal.
      </p>
      <p className="mx-auto m-0 max-w-sm text-xs leading-relaxed text-[#888]" style={{ fontFamily: 'Inter, sans-serif' }}>
        Please contact your system administrator to request access.
      </p>
    </div>
 
    <button
      type="button"
      onClick={onSignOut}
      className="rounded-lg bg-[#402060] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#35134f] focus-visible:outline-2 focus-visible:outline-[#402060]"
    >
      Sign out
    </button>
  </div>
);
 
interface Props {
  children: React.ReactNode;
  requiredRole?: UserRole;
  /** Only Application Administrators may open this route; everyone else goes back to the dashboard. */
  requireAdmin?: boolean;
}
 
const ProtectedRoute: React.FC<Props> = ({ children, requiredRole, requireAdmin }) => {
  const { user, isLoading, logout } = useAuth();
  const location = useLocation();
 
  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f8f6fb' }}>
        <div style={{ color: '#5b2c91', fontFamily: 'Inter, sans-serif' }}>Loading…</div>
      </div>
    );
  }
 
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
 
  // dbRoles is set after a successful lookup; lookup failures are sign-in errors.
  // An empty array means the SSO user authenticated but has no DB account — block all routes.
  if (user.dbRoles !== undefined && user.dbRoles.length === 0) {
    return <NotRegisteredScreen onSignOut={() => void logout()} />;
  }
 
  if (requireAdmin && !hasAdministratorRole(user)) {
    return <Navigate to="/applications" replace />;
  }

  if (requiredRole === 'Requester') {
    if (!getStaffingAccess(user).canCreateRequests) {
      return <Navigate to="/applications" replace />;
    }
  } else if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/applications" replace />;
  }
 
  return <>{children}</>;
};
 
export default ProtectedRoute;
 
 