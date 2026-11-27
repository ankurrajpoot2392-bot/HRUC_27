import { beforeEach, expect, it, vi } from 'vitest';
import axios from 'axios';
import client from '../../src/shared/api-client/axiosClient';
import { trackApiFailure } from '../../src/shared/telemetry/appInsights';

const auth = vi.hoisted(() => ({ getAccessToken: vi.fn(), invalidateSession: vi.fn() }));
vi.mock('../../src/shared/auth/entraAuth', () => auth);
vi.mock('../../src/shared/telemetry/appInsights', () => ({
  createRequestCorrelationId: vi.fn(() => '00000000-0000-4000-8000-000000000001'),
  trackApiFailure: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
  auth.getAccessToken.mockResolvedValue('current-token');
});

it('sends the current access token to the shared API', async () => {
  await client.get('/requests', { adapter: async config => {
    expect(config.headers.Authorization).toBe('Bearer current-token');
    expect(config.headers.get('X-Correlation-ID')).toMatch(/^[0-9a-f-]{36}$/i);
    return { data: [], status: 200, statusText: 'OK', headers: {}, config };
  } });
  expect(auth.getAccessToken).toHaveBeenCalledTimes(1);
});

it.each([401, 403])('handles HTTP %i with the correct session behavior', async status => {
  await expect(client.get('/requests', { adapter: async config => {
    const correlationId = config.headers.get('X-Correlation-ID');
    throw new axios.AxiosError('Denied', undefined, config, undefined, {
      data: {}, status, statusText: 'Denied', headers: {}, config,
    });
  } })).rejects.toThrow(status === 401 ? 'Please sign in again' : 'You do not have permission');
  expect(auth.invalidateSession).toHaveBeenCalledTimes(status === 401 ? 1 : 0);
  expect(trackApiFailure).toHaveBeenCalledWith({
    source: 'axios', method: 'get', endpoint: '/requests', status, failureType: 'http', correlationId: expect.stringMatching(/^[0-9a-f-]{36}$/i),
  });
});

it('reports network failures without changing the rejected error', async () => {
  await expect(client.get('/requests', { adapter: async config => {
    throw new axios.AxiosError('Network Error', 'ERR_NETWORK', config);
  } })).rejects.toThrow('Network Error');
  expect(trackApiFailure).toHaveBeenCalledWith({
    source: 'axios', method: 'get', endpoint: '/requests', status: 0, failureType: 'network', correlationId: expect.stringMatching(/^[0-9a-f-]{36}$/i),
  });
});

it('does not send a request when silent token acquisition fails', async () => {
  auth.getAccessToken.mockRejectedValue(new Error('Session expired'));
  const adapter = vi.fn();
  await expect(client.get('/requests', { adapter })).rejects.toThrow('Session expired');
  expect(adapter).not.toHaveBeenCalled();
});
