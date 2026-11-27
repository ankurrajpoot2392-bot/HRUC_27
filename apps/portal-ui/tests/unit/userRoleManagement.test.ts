import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  fetchUserRoles: vi.fn(),
  fetchUserRoleOptions: vi.fn(),
  saveUserRoles: vi.fn(),
  removeUserRoles: vi.fn(),
}));
vi.mock('../../src/api/userRoleApi', () => api);

import {
  buildUserRoleDefinition,
  mapAssignmentToRecord,
  submitUserRoleAction,
} from '../../src/use-cases/pages/Administration/useUserRoleManagement';

beforeEach(() => {
  vi.clearAllMocks();
  api.saveUserRoles.mockResolvedValue({ principalId: 1 });
  api.removeUserRoles.mockResolvedValue({ principalId: 1 });
});

describe('user role management mapping', () => {
  it('shows role names in the table and keeps role ids for the form', () => {
    const record = mapAssignmentToRecord({
      principalId: 12, principalType: 'User', name: 'Adam Turner', email: 'adam@hruc.example', isActive: false,
      roles: [{ roleId: 1, roleCode: 'STAFFING_REQUESTER', roleName: 'Requester' }, { roleId: 5, roleCode: 'POD_VIEWER', roleName: 'POD Viewer' }],
    });
    expect(record).toEqual({
      id: '12', name: 'Adam Turner', email: 'adam@hruc.example', status: 'Inactive',
      assignedRoles: ['Requester', 'POD Viewer'], roleIds: ['1', '5'],
    });
  });

  it('fills the form from the real roles and the users who have no role yet', () => {
    const definition = buildUserRoleDefinition({
      roles: [{ roleId: 1, roleCode: 'STAFFING_REQUESTER', roleName: 'Requester' }],
      principals: [{ principalId: 40, principalType: 'User', email: 'new@hruc.example', displayName: 'New Person' }],
    });
    const byKey = Object.fromEntries(definition.fields.map(field => [field.key, field]));
    expect(byKey.principalId.options).toEqual([{ value: '40', label: 'New Person (new@hruc.example)' }]);
    expect(byKey.principalId.showOn).toBe('add');
    expect(byKey.roleIds.options).toEqual([{ value: '1', label: 'Requester' }]);
    expect(byKey.status.readOnly).toBe(true);
    expect(byKey.status.showOn).toBe('edit');
    expect(definition.rows).toEqual([]);
  });
});

describe('user role management actions', () => {
  it('assigns roles to the user picked in the Add form', async () => {
    await submitUserRoleAction({ mode: 'add' }, { id: '', principalId: '40', roleIds: ['1', '3'] });
    expect(api.saveUserRoles).toHaveBeenCalledWith(40, [1, 3]);
  });

  it('amends the roles of the row being edited, not a user typed into the form', async () => {
    await submitUserRoleAction(
      { mode: 'edit', record: { id: '12', name: 'Adam', roleIds: ['1'] } },
      { id: '12', name: 'Adam', principalId: '99', roleIds: ['2'] },
    );
    expect(api.saveUserRoles).toHaveBeenCalledWith(12, [2]);
  });

  it('removes all roles of the user on delete', async () => {
    await submitUserRoleAction({ mode: 'delete', record: { id: '12', name: 'Adam' } }, { id: '12' });
    expect(api.removeUserRoles).toHaveBeenCalledWith(12);
  });

  it('does not call the API without a user or without a role', async () => {
    await expect(submitUserRoleAction({ mode: 'add' }, { id: '', roleIds: ['1'] })).rejects.toThrow('Select a user or group.');
    await expect(submitUserRoleAction({ mode: 'add' }, { id: '', principalId: '40', roleIds: [] })).rejects.toThrow('Select at least one role.');
    expect(api.saveUserRoles).not.toHaveBeenCalled();
  });
});

describe('user role API client', () => {
  const auth = vi.hoisted(() => ({ getAccessToken: vi.fn(), invalidateSession: vi.fn() }));
  vi.mock('../../src/shared/auth/entraAuth', () => auth);
  vi.mock('../../src/shared/auth/authSession', () => ({
    getAuthSession: () => ({ user: { id: 'u1', email: 'admin@hruc.example' } }),
  }));
  vi.mock('../../src/shared/telemetry/appInsights', () => ({
    createRequestCorrelationId: vi.fn(() => '00000000-0000-4000-8000-000000000001'),
    trackApiFailure: vi.fn(),
  }));

  beforeEach(() => {
    auth.getAccessToken.mockResolvedValue('api-token');
    vi.stubEnv('VITE_API_BASE_URL', '');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('sends the role ids to PUT /user-roles/{id} with the bearer token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, data: { principalId: 12 } })));
    vi.stubGlobal('fetch', fetchMock);
    vi.resetModules();
    const real = await vi.importActual<typeof import('../../src/api/userRoleApi')>('../../src/api/userRoleApi');

    await real.saveUserRoles(12, [1, 3]);

    expect(fetchMock).toHaveBeenCalledWith('/api/user-roles/12', expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ roleIds: [1, 3] }),
      headers: expect.objectContaining({ Authorization: 'Bearer api-token' }),
    }));
  });

  it('shows the server message when the API refuses the change', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: false, message: 'You cannot remove your own administrator access.' }), { status: 400 })));
    vi.resetModules();
    const real = await vi.importActual<typeof import('../../src/api/userRoleApi')>('../../src/api/userRoleApi');

    await expect(real.saveUserRoles(12, [1])).rejects.toThrow('You cannot remove your own administrator access.');
  });
});
