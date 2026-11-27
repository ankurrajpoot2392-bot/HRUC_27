import { expect, it } from 'vitest';
import { canViewStaffingRequest, getStaffingAccess } from '../../src/use-cases/staffing-request/staffingAccess';
import type { StaffingRequest, UserInfo, UserRole } from '../../src/shared/types';

const request = { requesterId: 'tenant:owner', department: 'Maths' } as StaffingRequest;
const user = (id: string, role: UserRole, department = 'Finance'): UserInfo => ({
  id, role, name: 'User', username: 'user@example.com', department,
});

it('does not grant Finance access from the department field', () => {
  const requester = user('tenant:other', 'Requester', 'Finance');
  expect(getStaffingAccess(requester)).toEqual({ canViewAllRequests: false, canExportRequests: false, canCreateRequests: true });
  expect(canViewStaffingRequest(requester, request)).toBe(false);
});

it('allows requesters to see their own requests across departments', () => {
  expect(canViewStaffingRequest(user('tenant:owner', 'Requester', 'Science'), request)).toBe(true);
  expect(canViewStaffingRequest(user('tenant:other', 'Requester', 'Maths'), request)).toBe(false);
});

it.each(['FinanceApprover', 'Administrator'] as const)('allows %s to view all requests and export the register', role => {
  const approver = user('tenant:other', role, 'English');
  expect(canViewStaffingRequest(approver, request)).toBe(true);
  expect(getStaffingAccess(approver)).toEqual({ canViewAllRequests: true, canExportRequests: true, canCreateRequests: false });
});

it('denies staffing access when signed out', () => {
  expect(canViewStaffingRequest(null, request)).toBe(false);
  expect(getStaffingAccess(null)).toEqual({ canViewAllRequests: false, canExportRequests: false, canCreateRequests: false });
});
