import type { UserInfo } from '../types';

// Show Entra's assigned role values; user.role is the mapped authorization role.
export function getEntraRoleLabel(user: UserInfo | null | undefined): string {
  if (user?.activeRoleCode) {
    return user.dbRoles?.find(
      role => role.roleCode === user.activeRoleCode
    )?.roleName ?? user.role;
  }

  if (user?.dbRoles?.length) {
    return [...new Set(user.dbRoles.map(r => r.roleName))].join(', ');
  }

  if (user?.appRoles?.length) {
    return user.appRoles.join(', ');
  }

  return user?.role ?? 'No assigned role';
}