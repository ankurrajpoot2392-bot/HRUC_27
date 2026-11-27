import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { getEntraRoleLabel } from '../auth/roleDisplay';
import HrucBrand from './HrucBrand';
import ManagementNavigation from './ManagementNavigation';
import { getStaffingAccess } from '../../use-cases/staffing-request/staffingAccess';
 
const ICONS = {
  home:      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 11.3 12 4l9 7.3v8.2a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5z"/><path d="M9 21v-6h6v6"/></svg>,
  requests:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>,
  plus:      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 5v14M5 12h14"/></svg>,
  alert:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3 2.5 20h19z"/><path d="M12 9v5M12 17h.01"/></svg>,
  finance:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 10h18M5 10v9M9 10v9M15 10v9M19 10v9M3 19h18M12 3l9 5H3z"/></svg>,
  committee: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="8" cy="8" r="3"/><circle cx="17" cy="7" r="2.4"/><path d="M3 20v-2a5 5 0 0 1 10 0v2M14 20v-1a4 4 0 0 1 7-2.6"/></svg>,
  urgent:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M13 2 4 14h7l-1 8 10-13h-7z"/></svg>,
  decisions: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M9 11.5 11 14l4.5-5"/><path d="M12 3 5 6v5c0 4.5 2.8 8.1 7 10 4.2-1.9 7-5.5 7-10V6z"/></svg>,
  insights:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>,
  agency:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M8 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/><circle cx="14" cy="7" r="4"/><path d="M4 15v5M2 17.5h4"/></svg>,
};
 
type IconKey = keyof typeof ICONS;
 
const DISABLED_ITEMS: [string, IconKey][] = [
  ['Clarification Centre',   'alert'],
  ['Finance Review',         'finance'],
  ['EC Pack & Decision',     'committee'],
  ['Urgent Fast-track',      'urgent'],
  ['Published Decisions',    'decisions'],
  ['XMS Order',              'requests'],
  ['XMS Approval',           'finance'],
  ['Reed Handoff',           'agency'],
  ['Process Map & Guidance', 'home'],
  ['Process & Insights',     'insights'],
];
 
const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const { canViewAllRequests, canCreateRequests } = getStaffingAccess(user);
  const navigate = useNavigate();
  const location = useLocation();
 
  const isActive = (path: string) => location.pathname.startsWith(path);
  const inStaffing = isActive('/temporary-staffing');
 
  if (location.pathname === '/applications') {
    return (
      <aside className="sticky top-0 flex h-svh flex-col overflow-y-auto bg-[#402060] text-white">
        <div className="flex h-[85px] shrink-0 items-center justify-center gap-2 px-2 lg:justify-start lg:px-5 2xl:px-8 [&_.hruc-symbol]:h-12 [&_.hruc-symbol]:w-12 [&_.hruc-symbol_svg]:size-12 [&_.hruc-copy]:hidden lg:[&_.hruc-copy]:block [&_.hruc-copy]:border-l [&_.hruc-copy]:border-white/80 [&_.hruc-copy]:py-2 [&_.hruc-copy]:pl-3 [&_.hruc-word]:text-[25px] [&_.hruc-name]:text-[4px] [&_.hruc-name]:tracking-normal [&_.hruc-product]:hidden">
          <HrucBrand />
        </div>
        <nav className="mt-[46px] space-y-4" aria-label="Main navigation">
          <button type="button" onClick={() => navigate('/applications')} aria-current="page" title="Dashboard" className="relative flex min-h-[52px] w-full items-center justify-center gap-3 rounded-r border-0 bg-white/10 px-3 py-3 text-left text-base font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white lg:justify-start lg:px-6">
            <span className="absolute inset-y-0 left-0 w-1.5 rounded-r bg-[#9380ff]" aria-hidden="true" />
            <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="3" y="15" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/></svg>
            <span className="hidden lg:inline">Dashboard</span>
            <span className="sr-only lg:hidden">Dashboard</span>
          </button>
          {/* <button type="button" onClick={() => navigate('/temporary-staffing/requests')} title={canViewAllRequests ? 'All Requests' : 'My Requests'} className="flex min-h-[52px] w-full items-center justify-center gap-3 border-0 bg-transparent px-3 py-3 text-left text-base font-medium text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white lg:justify-start lg:px-6">
            <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3" cy="6" r=".7"/><circle cx="3" cy="12" r=".7"/><circle cx="3" cy="18" r=".7"/></svg>
            <span className="hidden lg:inline">{canViewAllRequests ? 'All Requests' : 'My Requests'}</span>
            <span className="sr-only lg:hidden">{canViewAllRequests ? 'All Requests' : 'My Requests'}</span>
          </button> */}
          {/* <ManagementNavigation /> */}
        </nav>
      </aside>
    );
  }
 
  return (
    <aside className="sidebar">
      <div className="brand" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <HrucBrand product="Temporary Staffing" />
      </div>
      <nav className="nav">
        <button onClick={() => navigate('/applications')} className={!inStaffing ? 'active' : ''}>
          {ICONS.home}<span>{inStaffing ? 'Application Dashboard' : 'Applications'}</span>
        </button>
        {inStaffing && (
          <>
            {/* <div className="section">Phase 1 · Temporary Staffing</div> */}
            <button onClick={() => navigate('/temporary-staffing/overview')} className={isActive('/temporary-staffing/overview') ? 'active' : ''}>
              {ICONS.home}<span>Overview</span>
            </button>
            {canViewAllRequests ? (
              <button onClick={() => navigate('/temporary-staffing/requests')} className={isActive('/temporary-staffing/requests') && !isActive('/temporary-staffing/my-requests') ? 'active' : ''}>
                {ICONS.requests}<span>All Requests</span>
              </button>
            ) : (
              <button onClick={() => navigate('/temporary-staffing/requests')} className={isActive('/temporary-staffing/requests') ? 'active' : ''}>
                {ICONS.requests}<span>My Requests</span>
              </button>
            )}
            {canViewAllRequests && canCreateRequests && (
              <button onClick={() => navigate('/temporary-staffing/my-requests')} className={isActive('/temporary-staffing/my-requests') ? 'active' : ''}>
                {ICONS.requests}<span>My Requests</span>
              </button>
            )}
            {canCreateRequests && (
              <button onClick={() => navigate('/temporary-staffing/new')} className={isActive('/temporary-staffing/new') ? 'active' : ''}>
                {ICONS.plus}<span>New Staffing Request</span>
              </button>
            )}
            {DISABLED_ITEMS.map(([label, icon]) => (
              <button key={label} className="nav-disabled" disabled title="">
                {ICONS[icon]}
                <span className="nav-label">{label}<em className="phase-tag">Later</em></span>
              </button>
            ))}
          </>
        )}
      </nav>
      <div className="side-spacer" />
      <div className="side-app">
        {inStaffing ? (
          <>
            <div className="label">Current application</div>
            <strong>Temporary &amp; Agency Staffing</strong>
            <small>{getEntraRoleLabel(user)}</small>
            <small>{user?.department || 'Department not available'}</small>
          </>
        ) : (
          <>
            <div className="label">Signed in</div>
            <strong>{user?.name}</strong>
            <small>{getEntraRoleLabel(user)}</small>
            <small>{user?.department || 'Department not available'}</small>
          </>
        )}
      </div>
    </aside>
  );
};
 
export default Sidebar;
 
 