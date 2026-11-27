import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const rows = [{ userId: 42, roleId: 8, roleCode: 'Requester' }];
const auth = vi.hoisted(() => ({ getAccessToken: vi.fn(), invalidateSession: vi.fn() }));
vi.mock('../../src/shared/auth/entraAuth', () => auth);
vi.mock('../../src/shared/telemetry/appInsights', () => ({
  createRequestCorrelationId: vi.fn(() => '00000000-0000-4000-8000-000000000001'),
  trackApiFailure: vi.fn(),
}));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  auth.getAccessToken.mockResolvedValue('renewed-api-token');
  vi.stubEnv('VITE_API_BASE_URL', '');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, data: rows }))));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('user detail API', () => {
  it('uses the Vite proxy and sends the sign-in API token before a full session exists', async () => {
    const { fetchUserDetail } = await import('../../src/api/userApi');
    expect(await fetchUserDetail('person@hruc.example', 'login-api-token')).toEqual(rows);
    expect(fetch).toHaveBeenCalledWith('/api/users/detail', expect.objectContaining({
      headers: expect.objectContaining({
        'X-User-Email': 'person@hruc.example',
        Authorization: 'Bearer login-api-token',
        'X-Correlation-ID': expect.stringMatching(/^[0-9a-f-]{36}$/i),
      }),
    }));
    expect(console.warn).not.toHaveBeenCalled();
    expect(auth.getAccessToken).not.toHaveBeenCalled();
  });

  it('honors an explicit API base URL without duplicate slashes', async () => {
    vi.stubEnv('VITE_API_BASE_URL', ' https://api.hruc.example/api/ ');
    const { fetchUserDetail } = await import('../../src/api/userApi');
    await fetchUserDetail('person@hruc.example', 'login-api-token');
    expect(fetch).toHaveBeenCalledWith('https://api.hruc.example/api/users/detail', expect.any(Object));
  });

  it('does not request a profile before an email is available', async () => {
    const { fetchUserDetail } = await import('../../src/api/userApi');
    expect(await fetchUserDetail('')).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('distinguishes an empty successful profile from a failed lookup', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ success: true, data: [] })));
    const { fetchUserDetail } = await import('../../src/api/userApi');
    expect(await fetchUserDetail('person@hruc.example', 'login-api-token')).toEqual([]);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it.each(['http', 'network', 'json', 'unsuccessful'])('reports a %s failure instead of treating it as an unregistered account', async failure => {
    if (failure === 'http') vi.mocked(fetch).mockResolvedValue(new Response('', { status: 500 }));
    if (failure === 'network') vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'));
    if (failure === 'json') vi.mocked(fetch).mockResolvedValue(new Response('<html>not JSON</html>'));
    if (failure === 'unsuccessful') vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ success: false })));
    const { fetchUserDetail } = await import('../../src/api/userApi');
    await expect(fetchUserDetail('person@hruc.example', 'login-api-token')).rejects.toThrow();
    const init = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    const requestCorrelationId = new Headers(init.headers).get('X-Correlation-ID');
    const { trackApiFailure } = await import('../../src/shared/telemetry/appInsights');
    expect(trackApiFailure).toHaveBeenCalledWith(expect.objectContaining({
      source: failure === 'unsuccessful' ? 'user-detail' : 'fetch-api-client', method: 'GET',
      endpoint: '/users/detail',
      correlationId: requestCorrelationId,
    }));
  });

  it('also routes authenticated API requests through the proxy', async () => {
    const { setAuthSession } = await import('../../src/shared/auth/authSession');
    setAuthSession({ token: 'token', expiresAt: '', user: {
      id: 'tenant:object', name: 'HRUC Person', username: 'person@hruc.example', role: 'Requester',
    } });
    const { apiClient } = await import('../../src/api/api-client');
    await apiClient.get('/users/detail');
    expect(fetch).toHaveBeenCalledWith('/api/users/detail', expect.objectContaining({ method: 'GET' }));
  });

  it('reports failed apiClient calls and preserves their rejection', async () => {
    const { setAuthSession } = await import('../../src/shared/auth/authSession');
    setAuthSession({ token: 'token', expiresAt: '', user: {
      id: 'tenant:object', name: 'HRUC Person', username: 'person@hruc.example', role: 'Requester',
    } });
    vi.mocked(fetch).mockResolvedValue(new Response('{}', { status: 500 }));
    const { apiClient } = await import('../../src/api/api-client');
    const endpoint = '/requisitions/42?email=person%40hruc.example';
    await expect(apiClient.get(endpoint)).rejects.toThrow('server could not process');
    const init = vi.mocked(fetch).mock.calls[0][1] as RequestInit;
    const requestCorrelationId = new Headers(init.headers).get('X-Correlation-ID');
    const { trackApiFailure } = await import('../../src/shared/telemetry/appInsights');
    expect(trackApiFailure).toHaveBeenCalledWith({
      source: 'fetch-api-client', method: 'GET', endpoint, status: 500, failureType: 'http', correlationId: requestCorrelationId,
    });
  });
});
