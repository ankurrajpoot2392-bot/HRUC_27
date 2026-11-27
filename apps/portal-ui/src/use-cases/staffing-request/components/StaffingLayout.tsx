
import React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import HrucBrand from '../../../shared/components/HrucBrand';
import { useAuth } from '../../../shared/auth/useAuth';
import { getStaffingAccess } from '../staffingAccess';
import { getEntraRoleLabel } from '../../../shared/auth/roleDisplay';
import ThemeSwitcher from '../../../shared/components/ThemeSwitcher';
import NotificationBell from '../../../shared/components/NotificationBell';
import RoleSwitcher from '../../../shared/components/RoleSwitcher';

const StaffingLayout: React.FC = () => {
  const { user, logout } = useAuth();

  // Notification visibility depends on the currently selected role.


const activeRoleCode = user?.activeRoleCode;

const canReceiveNotifications =
  activeRoleCode !== 'POD_VIEWER';

  const location = useLocation();
  const navigate = useNavigate();

  const { canViewAllRequests, canCreateRequests } =
    getStaffingAccess(user);

  const initials =
    user?.name
      ?.split(' ')
      .map(w => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() ?? '?';

  const role = getEntraRoleLabel(user);

  const isActive = (path: string) =>
    location.pathname === path ||
    location.pathname.startsWith(path + '/');

  const navLink = (
    to: string,
    label: string,
    icon: React.ReactNode,
    active: boolean,
  ) => (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={`relative flex min-h-[52px] items-center justify-center gap-3 px-3 py-3 text-sm text-white no-underline transition-colors focus-visible:outline-2 focus-visible:outline-white lg:justify-start lg:px-6 ${
        active
          ? 'rounded-r bg-white/10 font-semibold'
          : 'font-medium hover:bg-white/10'
      }`}
    >
      {active && (
        <span
          className="absolute inset-y-0 left-0 w-1.5 rounded-r bg-[#9380ff]"
          aria-hidden="true"
        />
      )}

      <span className="size-5 shrink-0">{icon}</span>
      <span className="hidden lg:inline">{label}</span>
    </Link>
  );

  const handleLogout = () => {
    void logout().then(() =>
      navigate('/login', { replace: true })
    );
  };

  return (
    <div className="grid min-h-svh grid-cols-[64px_minmax(0,1fr)] gap-0 bg-[#f6f7f9] text-[#111] lg:grid-cols-[184px_minmax(0,1fr)] 2xl:grid-cols-[214px_minmax(0,1fr)]">

      {/* Sidebar */}
      <aside className="sticky top-0 flex h-svh flex-col overflow-y-auto bg-[#402060] text-white">

        <div className="flex h-[85px] shrink-0 items-center justify-center gap-2 px-2 lg:justify-start lg:px-5 2xl:px-8 [&_.hruc-symbol]:size-12 [&_.hruc-symbol_svg]:size-12 [&_.hruc-copy]:hidden lg:[&_.hruc-copy]:block [&_.hruc-copy]:border-l [&_.hruc-copy]:border-white/80 [&_.hruc-copy]:py-2 [&_.hruc-copy]:pl-3 [&_.hruc-word]:text-[25px] [&_.hruc-name]:text-[4px] [&_.hruc-name]:tracking-normal [&_.hruc-product]:hidden">
          <HrucBrand />
        </div>

        <nav
          className="mt-[46px] space-y-1 px-0"
          aria-label="Staffing navigation"
        >
          {navLink(
            '/applications',
            'Dashboard',
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <rect x="3" y="3" width="6" height="6" rx="1"/>
              <rect x="15" y="3" width="6" height="6" rx="1"/>
              <rect x="3" y="15" width="6" height="6" rx="1"/>
              <rect x="15" y="15" width="6" height="6" rx="1"/>
            </svg>,
            false,
          )}

          {navLink(
            '/temporary-staffing/overview',
            'Overview',
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M3 12l9-9 9 9"/>
              <path d="M9 21V12h6v9"/>
            </svg>,
            isActive('/temporary-staffing/overview'),
          )}

          {navLink(
            '/temporary-staffing/requests',
            canViewAllRequests ? 'All Requests' : 'My Requests',
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M8 6h13M8 12h13M8 18h13"/>
              <circle cx="3" cy="6" r=".7"/>
              <circle cx="3" cy="12" r=".7"/>
              <circle cx="3" cy="18" r=".7"/>
            </svg>,
            isActive('/temporary-staffing/requests') &&
              !isActive('/temporary-staffing/my-requests'),
          )}

          {canViewAllRequests &&
            canCreateRequests &&
            navLink(
              '/temporary-staffing/my-requests',
              'My Requests',
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M8 6h13M8 12h13M8 18h13"/>
                <circle cx="3" cy="6" r=".7"/>
                <circle cx="3" cy="12" r=".7"/>
                <circle cx="3" cy="18" r=".7"/>
              </svg>,
              isActive('/temporary-staffing/my-requests'),
            )}
        </nav>
      </aside>

      {/* Main area */}
      <main className="flex min-w-0 flex-col">

        <header className="flex min-h-[85px] shrink-0 flex-wrap items-center justify-end gap-x-3 gap-y-2 border-0 border-b border-solid border-[#ededed] bg-white px-4 py-3 sm:px-8">

          <RoleSwitcher
            currentRoleLabel={getEntraRoleLabel(user)}
          />

          {/* Show notification bell only for eligible active roles */}
          {canReceiveNotifications && <NotificationBell />}

          <ThemeSwitcher />

          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#ede6f6] text-sm font-bold text-[#402060]"
            aria-hidden="true"
          >
            {initials}
          </span>

          <div className="hidden min-w-0 max-w-[180px] sm:block">
            <strong className="block truncate text-sm font-semibold text-[#404040]">
              {user?.name ?? 'User'}
            </strong>

            <span className="block truncate text-xs text-[#606060]">
              {role}
            </span>
          </div>

          <details className="relative">

            <summary
              className="flex size-8 cursor-pointer list-none items-center justify-center rounded-full text-[#737373] hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-[#402060]"
              aria-label="Account menu"
            >
              <svg
                className="size-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6"/>
              </svg>
            </summary>

            <div className="absolute top-full right-0 z-20 mt-1 w-44 rounded-xl border border-solid border-gray-200 bg-white p-2 shadow-lg">

              <div className="mb-2 border-b border-gray-100 px-3 pb-2 text-xs text-[#777]">
                {user?.department || 'Department not available'}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full rounded-lg border-0 bg-[#f3edf8] px-3 py-2 text-left text-sm font-medium text-[#402060] hover:bg-[#e8dbf3] focus-visible:outline-2 focus-visible:outline-[#402060]"
              >
                Sign out
              </button>

            </div>
          </details>

        </header>

        <div className="flex flex-1 flex-col p-4 xl:p-6 2xl:p-8">
          <Outlet />
        </div>

      </main>
    </div>
  );
};

export default StaffingLayout;
