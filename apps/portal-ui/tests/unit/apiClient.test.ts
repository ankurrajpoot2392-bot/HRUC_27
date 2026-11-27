import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { apiClient, ApiClientError } from '../../src/api/api-client';
import { getAuthSession, setAuthSession } from '../../src/shared/auth/authSession';
import { staffingRequestApi } from '../../src/use-cases/staffing-request/api/staffingRequestApi';
import { notificationApi } from '../../src/api/notificationApi';
import { trackApiFailure } from '../../src/shared/telemetry/appInsights';

const auth = vi.hoisted(() => ({ getAccessToken: vi.fn(), invalidateSession: vi.fn() }));
vi.mock('../../src/shared/auth/entraAuth', () => auth);
vi.mock('../../src/shared/telemetry/appInsights', () => ({
  createRequestCorrelationId: () => '00000000-0000-4000-8000-000000000001', trackApiFailure: vi.fn(),
}));

const signIn = (id = 'tenant:owner') => setAuthSession({ token: 'old-api-token', expiresAt: '2030-01-01', user: {
  id, name: 'Owner', username: 'owner@hruc.example', role: 'Requester', dbUserId: 7,
  activeRoleCode: 'STAFFING_REQUESTER', dbRoles: [{ userId: 7, userEmail: 'owner@hruc.example', roleId: 1, roleCode: 'STAFFING_REQUESTER', roleName: 'Requester' }],
} });

beforeEach(() => {
  vi.resetAllMocks();
  signIn();
  auth.getAccessToken.mockResolvedValue('renewed-api-token');
  auth.invalidateSession.mockImplementation(() => setAuthSession(null));
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}')));
});
afterEach(() => { vi.unstubAllGlobals(); setAuthSession(null); });

it.each(['get', 'post', 'put', 'patch', 'delete'] as const)('sends a current API token and existing headers on %s', async method => {
  if (method === 'get' || method === 'delete') await apiClient[method]('/requests');
  else await apiClient[method]('/requests', { value: 1 });
  const init = vi.mocked(fetch).mock.calls[0][1]!;
  expect(init.method).toBe(method.toUpperCase());
  expect(init.headers).toMatchObject({
    Authorization: 'Bearer renewed-api-token', 'X-User-Email': 'owner@hruc.example', 'X-User-Id': '7',
    'X-User-Role': 'STAFFING_REQUESTER', 'X-Correlation-ID': '00000000-0000-4000-8000-000000000001',
  });
  expect(auth.getAccessToken).toHaveBeenCalledOnce();
});

it('does not send a request or fall back to identity headers if token acquisition fails', async () => {
  auth.getAccessToken.mockRejectedValue(new Error('Interaction required'));
  await expect(apiClient.get('/requests')).rejects.toThrow('Interaction required');
  expect(fetch).not.toHaveBeenCalled();
});

it('does not send a request when MSAL returns an empty token', async () => {
  auth.getAccessToken.mockResolvedValue('');
  await expect(apiClient.get('/requests')).rejects.toThrow('API access token is required');
  expect(fetch).not.toHaveBeenCalled();
});

it('supports the initial profile lookup with the sign-in API token before a session exists', async () => {
  setAuthSession(null);
  await apiClient.get('/users/detail', { accessToken: 'login-api-token', headers: { 'X-User-Email': 'owner@hruc.example' } });
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/users/detail'), expect.objectContaining({
    headers: expect.objectContaining({ Authorization: 'Bearer login-api-token', 'X-User-Email': 'owner@hruc.example' }),
  }));
  expect(auth.getAccessToken).not.toHaveBeenCalled();
});

it('returns a bootstrap 401 to the sign-in flow without starting a second sign-in flow', async () => {
  vi.mocked(fetch).mockResolvedValue(new Response('{}', { status: 401 }));
  await expect(apiClient.get('/users/detail', { accessToken: 'login-api-token' })).rejects.toMatchObject({ status: 401 });
  expect(auth.invalidateSession).not.toHaveBeenCalled();
  expect(fetch).toHaveBeenCalledOnce();
});

it('routes multipart uploads through the authenticated client without setting the boundary manually', async () => {
  vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ success: true, data: { url: 'https://storage.example/file' } })));
  const file = new File(['content'], 'Sample.txt', { type: 'text/plain' });
  expect(await staffingRequestApi.uploadAttachment(file)).toBe('https://storage.example/file');
  const init = vi.mocked(fetch).mock.calls[0][1]!;
  const headers = new Headers(init.headers);
  expect(headers.get('Authorization')).toBe('Bearer renewed-api-token');
  expect(headers.has('Content-Type')).toBe(false);
  expect(init.body).toBeInstanceOf(FormData);
  expect((init.body as FormData).get('file')).toBe(file);
});

it('authenticates notifications through the same client', async () => {
  vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ success: true, data: { unreadCount: 2 } })));
  expect(await notificationApi.getUnreadCount()).toBe(2);
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/notifications/unread-count'), expect.objectContaining({
    headers: expect.objectContaining({ Authorization: 'Bearer renewed-api-token' }),
  }));
});

it.each([401, 403, 500])('handles HTTP %i without retrying the request', async status => {
  vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ message: 'Backend explanation' }), { status }));
  const error = await apiClient.post('/requests', {}).catch(error => error);
  expect(error).toBeInstanceOf(ApiClientError);
  expect(error.status).toBe(status);
  expect(error.message).toBe(status === 401 ? 'Your API session could not be authenticated. Please sign in again.' : 'Backend explanation');
  expect(auth.invalidateSession).toHaveBeenCalledTimes(status === 401 ? 1 : 0);
  expect(fetch).toHaveBeenCalledOnce();
  expect(trackApiFailure).toHaveBeenCalledWith(expect.objectContaining({ status, failureType: 'http' }));
});

it('shows access denied for a non-JSON 403 without signing out', async () => {
  vi.mocked(fetch).mockResolvedValue(new Response('<html>Forbidden</html>', { status: 403 }));
  await expect(apiClient.get('/requests')).rejects.toThrow('You do not have permission');
  expect(auth.invalidateSession).not.toHaveBeenCalled();
});

it('does not send a request for a session that changed while obtaining its token', async () => {
  auth.getAccessToken.mockImplementation(async () => { signIn('tenant:other'); return 'old-account-token'; });
  await expect(apiClient.get('/requests')).rejects.toThrow('session has changed');
  expect(fetch).not.toHaveBeenCalled();
});

it('does not let a late 401 sign a different user out', async () => {
  vi.mocked(fetch).mockImplementation(async () => { signIn('tenant:other'); return new Response('{}', { status: 401 }); });
  await expect(apiClient.get('/requests')).rejects.toMatchObject({ status: 401 });
  expect(getAuthSession()?.user.id).toBe('tenant:other');
  expect(auth.invalidateSession).not.toHaveBeenCalled();
});
