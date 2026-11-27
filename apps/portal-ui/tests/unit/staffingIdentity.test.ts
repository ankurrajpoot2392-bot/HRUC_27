import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setAuthSession } from '../../src/shared/auth/authSession';
import { staffingRequestApi } from '../../src/use-cases/staffing-request/api/staffingRequestApi';
import { resetMockData } from '../../src/use-cases/data/mockData';
import type { UserInfo } from '../../src/shared/types';

vi.mock('../../src/shared/components/Toast', () => ({ toast: vi.fn() }));

const signIn = (id: string, role: UserInfo['role'] = 'Requester', department = 'Maths') => setAuthSession({
  token: 'test', expiresAt: '2030-01-01', user: { id, name: id, username: id, role, department },
});

beforeEach(() => {
  resetMockData();
  setAuthSession(null);
  vi.useFakeTimers();
});

afterEach(() => { vi.useRealTimers(); });

it('keeps requests owned by each real Entra user and denies another requester access', async () => {
  signIn('tenant:first');
  const initial = staffingRequestApi.getAll();
  await vi.runAllTimersAsync();
  expect(await initial).toEqual([]);
  const creation = staffingRequestApi.create({
    department: 'Maths', costCentre: 'CC-4102', requirementType: 'Cover', requestType: 'New',
    establishmentNumber: 'EST-1', estimatedCost: 100, businessJustification: 'Test',
    isUrgent: false, budgetStatus: 'Available', preambleConfirmed: true,
  });
  await vi.runAllTimersAsync();
  const request = await creation;
  expect(request.requesterId).toBe('tenant:first');
  signIn('tenant:second');
  const others = staffingRequestApi.getAll();
  await vi.runAllTimersAsync();
  expect(await others).toEqual([]);
  const detail = expect(staffingRequestApi.getById(request.id)).rejects.toThrow('not found');
  await vi.runAllTimersAsync();
  await detail;
  signIn('tenant:administrator', 'Administrator');
  const register = staffingRequestApi.getAll();
  await vi.runAllTimersAsync();
  expect(await register).toHaveLength(7);
});

it('does not create a request under a demo identity when signed out', async () => {
  const creation = expect(staffingRequestApi.create({} as never)).rejects.toThrow('sign in as a Requester');
  await vi.runAllTimersAsync();
  await creation;
});

it('lets Finance Approvers see the complete register and another requester\'s detail', async () => {
  signIn('tenant:finance', 'FinanceApprover', 'Finance');
  const all = staffingRequestApi.getAll();
  const stats = staffingRequestApi.getDashboard();
  const detail = staffingRequestApi.getById(1);
  await vi.runAllTimersAsync();
  expect(await all).toHaveLength(6);
  expect((await stats).totalRequests).toBe(6);
  expect((await detail).requesterId).toBe(2);
});

it('filters requester dashboard totals by identity rather than department', async () => {
  signIn('tenant:requester', 'Requester', 'Finance');
  const all = staffingRequestApi.getAll();
  const stats = staffingRequestApi.getDashboard();
  await vi.runAllTimersAsync();
  expect(await all).toEqual([]);
  expect((await stats).totalRequests).toBe(0);
});

it.each(['FinanceApprover', 'Administrator'] as const)('denies request creation for the %s reporting role', async role => {
  signIn('tenant:reporting', role);
  await expect(staffingRequestApi.create({} as never)).rejects.toThrow('sign in as a Requester');
});

it('rejects a submission when the signed-in identity changes during the request', async () => {
  signIn('tenant:first');
  const creation = expect(staffingRequestApi.create({} as never)).rejects.toThrow('session changed');
  signIn('tenant:second');
  await vi.runAllTimersAsync();
  await creation;
});

it('denies register exports when called directly by a Requester or signed-out user', () => {
  expect(() => staffingRequestApi.exportCsv()).toThrow('Only Finance Approvers');
  signIn('tenant:requester');
  expect(() => staffingRequestApi.exportCsv()).toThrow('Only Finance Approvers');
  expect(() => staffingRequestApi.exportExcel()).toThrow('Only Finance Approvers');
});
