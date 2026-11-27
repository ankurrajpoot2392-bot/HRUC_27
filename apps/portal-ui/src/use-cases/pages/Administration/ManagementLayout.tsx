import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import HrucBrand from '../../../shared/components/HrucBrand';
import ManagementNavigation from '../../../shared/components/ManagementNavigation';
import ThemeSwitcher from '../../../shared/components/ThemeSwitcher';
import { useAuth } from '../../../shared/auth/useAuth';
import { getEntraRoleLabel } from '../../../shared/auth/roleDisplay';

// Layout for the administration pages. The header shows the signed in user.
const ManagementLayout: React.FC = () => {
  const { user } = useAuth();
  const displayName = user?.name || user?.email || 'Signed in user';
  const initials = displayName.split(' ').filter(Boolean).map(word => word[0]).join('').slice(0, 2).toUpperCase() || '?';
  const roleLabel = getEntraRoleLabel(user);

  return (
  <div className="grid min-h-svh grid-cols-[64px_minmax(0,1fr)] gap-0 bg-white lg:grid-cols-[214px_minmax(0,1fr)]">
    <aside className="sticky top-0 flex h-svh flex-col overflow-y-auto bg-[#402060] text-white">
      <div className="flex h-[85px] shrink-0 items-center justify-center px-2 lg:justify-start lg:px-5 [&_.hruc-symbol]:size-11 [&_.hruc-symbol_svg]:size-11 [&_.hruc-copy]:hidden lg:[&_.hruc-copy]:block [&_.hruc-copy]:border-l [&_.hruc-copy]:border-white/80 [&_.hruc-copy]:py-2 [&_.hruc-copy]:pl-3 [&_.hruc-word]:text-[25px] [&_.hruc-name]:text-[4px] [&_.hruc-name]:tracking-normal [&_.hruc-product]:hidden"><HrucBrand /></div>
      <nav className="mt-10 space-y-3 pb-6" aria-label="Management navigation">
        <Link to="/applications" title="Dashboard" className="flex min-h-[52px] items-center justify-center gap-3 px-3 py-3 text-sm text-white no-underline hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white lg:justify-start lg:px-4">
          <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="3" y="15" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/></svg>
          <span className="hidden lg:inline">Dashboard</span><span className="sr-only lg:hidden">Dashboard</span>
        </Link>
        <Link to="/temporary-staffing/requests" title="My Request" className="flex min-h-[52px] items-center justify-center gap-3 px-3 py-3 text-sm text-white no-underline hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white lg:justify-start lg:px-4">
          <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3" cy="6" r=".7"/><circle cx="3" cy="12" r=".7"/><circle cx="3" cy="18" r=".7"/></svg>
          <span className="hidden lg:inline">My Request</span><span className="sr-only lg:hidden">My Request</span>
        </Link>
        <ManagementNavigation />
      </nav>
    </aside>
    <main className="min-w-0">
      <header className="flex min-h-[85px] flex-wrap items-center justify-end gap-3 border-0 border-b border-solid border-[#ededed] bg-white px-4 py-3 sm:gap-5 sm:px-[30px]">
        <span className="flex size-9 items-center justify-center text-[#8c72f8]" role="img" aria-label="Notifications"><svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></span>
        <ThemeSwitcher />
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#ede6f6] text-sm font-bold text-[#402060]" aria-hidden="true">{initials}</span>
        <div className="hidden sm:block"><strong className="block text-sm font-semibold text-[#404040]">{displayName}</strong><span className="block text-xs text-[#606060]">{roleLabel}</span></div>
        <svg className="size-5 shrink-0 text-[#777]" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="#ddd"/><path d="m9 10 3 3 3-3"/></svg>
      </header>
      <div className="p-4 xl:p-6 2xl:p-[30px]"><Outlet /></div>
    </main>
  </div>
  );
};

export default ManagementLayout;
