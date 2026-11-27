import type { UserInfo } from '../types';

export const ADMINISTRATOR_ROLE_CODE = 'ADMINISTRATOR';

/**
 * True when the user has been given the Application Administrator role in the database.
 * It looks at every assigned role, not only the role the user is currently working as,
 * so an administrator can still open the administration pages while working as a Requester.
 * The API checks the same rule again on every call, so this only decides what the screen shows.
 */
export function hasAdministratorRole(user: UserInfo | null | undefined): boolean {
  return user?.dbRoles?.some(role => role.roleCode === ADMINISTRATOR_ROLE_CODE) === true;
}
