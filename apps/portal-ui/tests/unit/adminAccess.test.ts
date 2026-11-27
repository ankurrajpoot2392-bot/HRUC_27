import { describe, expect, it } from 'vitest';
import { hasAdministratorRole } from '../../src/shared/auth/adminAccess';
import type { UserInfo } from '../../src/shared/types';

const userWith = (roleCodes: string[] | undefined, activeRoleCode?: string): UserInfo =>
  ({
    id: '1',
    name: 'Test User',
    email: 'test.user@example.test',
    role: 'Requester',
    activeRoleCode,
    dbRoles: roleCodes?.map((roleCode, index) => ({ roleId: index + 1, roleCode, roleName: roleCode })),
  }) as unknown as UserInfo;

describe('hasAdministratorRole', () => {
  it('is true when the Application Administrator role is assigned', () => {
    expect(hasAdministratorRole(userWith(['STAFFING_REQUESTER', 'ADMINISTRATOR']))).toBe(true);
  });

  it('is true even when the user is currently working as another role', () => {
    expect(hasAdministratorRole(userWith(['STAFFING_REQUESTER', 'ADMINISTRATOR'], 'STAFFING_REQUESTER'))).toBe(true);
  });

  it('is false for users without the role', () => {
    expect(hasAdministratorRole(userWith(['STAFFING_REQUESTER']))).toBe(false);
    expect(hasAdministratorRole(userWith(['SUPER ADMINISTRATOR']))).toBe(false);
  });

  it('is false when roles are missing or nobody is signed in', () => {
    expect(hasAdministratorRole(userWith(undefined))).toBe(false);
    expect(hasAdministratorRole(null)).toBe(false);
    expect(hasAdministratorRole(undefined)).toBe(false);
  });
});
