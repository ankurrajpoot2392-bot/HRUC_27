import React from 'react';
import { NavLink } from 'react-router-dom';
import { MANAGEMENT_LINKS } from '../../use-cases/pages/Administration/managementData';
import { useAuth } from '../auth/useAuth';
import { hasAdministratorRole } from '../auth/adminAccess';

// Only the User Role Management link is limited to Application Administrators. The other links are unchanged.
const ManagementNavigation: React.FC = () => {
  const { user } = useAuth();
  const isAdministrator = hasAdministratorRole(user);
  const visibleLinks = MANAGEMENT_LINKS.filter(item => item.kind !== 'user-roles' || isAdministrator);

  return <>
  {visibleLinks.map(item => (
    <NavLink key={item.path} to={item.path} title={item.label} className={({ isActive }) => `relative flex min-h-[52px] items-center justify-center gap-3 rounded-r px-3 py-3 text-sm font-medium text-white no-underline hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white lg:justify-start lg:px-4 ${isActive ? 'bg-white/10 before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:rounded-r before:bg-[#9380ff]' : ''}`}>
      <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {item.kind === 'establishments' ? <><path d="M4 21V3h12v18M16 9h4v12M2 21h20M8 7h4M8 11h4M8 15h4M9 21v-3h2v3"/></>
          : item.kind === 'positions' || item.kind === 'rate-cards' ? <><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V3h8v4M3 12a20 20 0 0 0 18 0M10 13h4v3h-4z"/></>
          : <><circle cx="8" cy="6" r="3"/><circle cx="18" cy="7" r="2"/><path d="M2 18v-3a6 6 0 0 1 12 0v3M16 12a4 4 0 0 1 6 3v3M6 21l2-2 2 2M17 20l2 2 2-2"/></>}
      </svg>
      <span className="hidden lg:inline">{item.label}</span>
      <span className="sr-only lg:hidden">{item.label}</span>
    </NavLink>
  ))}
</>;
};

export default ManagementNavigation;
