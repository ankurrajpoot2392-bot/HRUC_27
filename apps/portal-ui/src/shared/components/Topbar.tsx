import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { getEntraRoleLabel } from '../auth/roleDisplay';
import ThemeSwitcher from './ThemeSwitcher';
import NotificationBell from './NotificationBell';
import RoleSwitcher from './RoleSwitcher';


const PAGE_TITLES: Record<string, string> = {
  '/applications': 'Application Dashboard',
  '/temporary-staffing/overview': 'Overview',
  '/temporary-staffing/requests': 'Requests',
  '/temporary-staffing/new': 'New Staffing Request',
};

const Topbar: React.FC = () => {
  const { user, logout, isAdmin, isFinanceApprover } = useAuth();

  const roleLabel = getEntraRoleLabel(user);
  const canReceiveNotifications =
  user?.activeRoleCode !== 'POD_VIEWER';
  const location = useLocation();
  const navigate = useNavigate();
  const inStaffing = location.pathname.startsWith('/temporary-staffing');
  const title = PAGE_TITLES[location.pathname] ?? (location.pathname.includes('/temporary-staffing/requests/') ? 'Request Detail' : 'Application');

  const initials = user?.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() ?? '?';
  const handleLogout = () => {
  void logout();
  navigate('/login', { replace: true });
};
  if (location.pathname === '/applications') {
    return (
      <header className="flex min-h-[85px] flex-wrap items-center justify-end gap-x-3 gap-y-2 border-0 border-b border-solid border-[#ededed] bg-white px-4 py-3 sm:gap-5 sm:px-[30px]">
        <RoleSwitcher currentRoleLabel={getEntraRoleLabel(user)} />
        {canReceiveNotifications && <NotificationBell />}
        <ThemeSwitcher />
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#ede6f6] text-sm font-bold text-[#402060]" aria-hidden="true">{initials}</span>
          <div className="hidden min-w-0 max-w-[200px] sm:block">
            <strong className="block truncate text-sm font-semibold text-[#404040]" title={user?.name}>{user?.name}</strong>
            <span className="block truncate text-xs text-[#606060]" title={roleLabel}>{roleLabel}</span>
          </div>
          <details className="relative">
            <summary className="flex size-8 cursor-pointer list-none items-center justify-center rounded-full text-[#737373] hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-brand-purple" aria-label="Account menu">
              <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="#ddd"/><path d="m9 10 3 3 3-3"/></svg>
            </summary>
            <div className="absolute top-10 right-0 z-20 w-60 rounded-xl border border-solid border-gray-200 bg-white p-3 shadow-lg">
              <p className="mt-0 mb-3 text-xs text-gray-600">{user?.department || 'Department not available'}</p>
              <button type="button" onClick={handleLogout} className="w-full rounded-lg border-0 bg-[#f3edf8] px-4 py-2 text-left text-sm font-medium text-[#402060] hover:bg-[#e8dbf3] focus-visible:outline-2 focus-visible:outline-brand-purple">Sign out</button>
            </div>
          </details>
        </div>
      </header>
    );
  }

  return (
    <header className="topbar" style={{ position: 'relative' }}>
      <div className="crumb">
        <strong>HRUC Hub</strong>
        <span>›</span>
        {inStaffing && <><span>Temporary Staffing</span><span>›</span></>}
        <span>{title}</span>
      </div>
      <div className="identity">
        <RoleSwitcher currentRoleLabel={getEntraRoleLabel(user)} />
        {canReceiveNotifications && <NotificationBell />}
        <ThemeSwitcher />
        <div className="meta">
          <strong>{user?.name}</strong>
          <span>{roleLabel} · {user?.department || 'Department not available'}</span>
        </div>
        <div className="avatar-lg">{initials}</div>
        <button className="btn-ghost" onClick={handleLogout} title="Sign out" style={{ padding: '8px' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M10 17l5-5-5-5M15 12H3"/><path d="M13 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>
          </svg>
        </button>
      </div>
    </header>
  );
};

export default Topbar;
