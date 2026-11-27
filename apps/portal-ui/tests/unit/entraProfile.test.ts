import { afterEach, expect, it, vi } from 'vitest';
import { trackApiFailure } from '../../src/shared/telemetry/appInsights';
import { trackEntraProfileDiagnostic } from '../../src/shared/telemetry/appInsights';
import { getEntraUserProfile } from '../../src/shared/auth/entraProfile';

vi.mock('../../src/shared/telemetry/appInsights', () => ({
  trackApiFailure: vi.fn(),
  trackEntraProfileDiagnostic: vi.fn(),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it('explicitly selects profile attributes and normalizes missing directory values', async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
    id: 'OBJECT', displayName: 'Person', mail: null, userPrincipalName: 'person@example.com',
    department: null, officeLocation: '', jobTitle: 'Teacher', givenName: 'Person', surname: 'Example',
  })));
  vi.stubGlobal('fetch', fetchMock);
  const profile = await getEntraUserProfile('graph-token');
  expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('department,jobTitle,officeLocation'), expect.objectContaining({
    headers: { Authorization: 'Bearer graph-token' }, signal: expect.any(AbortSignal),
  }));
  expect(profile).toMatchObject({
    entraObjectId: 'object', email: null, userPrincipalName: 'person@example.com',
    department: null, officeLocation: null, jobTitle: 'Teacher',
  });
  expect(trackEntraProfileDiagnostic).toHaveBeenCalledWith(profile);
});

it('sends profile diagnostics when the configured level includes debug', async () => {
  vi.stubEnv('VITE_LOG_LEVEL', 'debug');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'OBJECT' }))));

  const profile = await getEntraUserProfile('graph-token');

  expect(profile.entraObjectId).toBe('object');
  expect(trackEntraProfileDiagnostic).toHaveBeenCalledWith(profile);
});

it.each([401, 403, 500])('reports HTTP %i without accepting its response as a profile', async status => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status })));
  await expect(getEntraUserProfile('graph-token')).rejects.toThrow(`(${status})`);
  expect(trackApiFailure).toHaveBeenCalledWith({
    source: 'microsoft-graph', method: 'GET', endpoint: '/v1.0/me', status, failureType: 'http',
  });
});

it.each([{}, null, { id: '' }, { id: 123 }])('rejects a profile without a valid object ID: %j', async data => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(data))));
  await expect(getEntraUserProfile('graph-token')).rejects.toThrow('invalid user profile');
});

it('surfaces connection failures without returning invented profile values', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  await expect(getEntraUserProfile('graph-token')).rejects.toThrow('Failed to fetch');
  expect(trackApiFailure).toHaveBeenCalledWith({
    source: 'microsoft-graph', method: 'GET', endpoint: '/v1.0/me', status: 0, failureType: 'network',
  });
});
