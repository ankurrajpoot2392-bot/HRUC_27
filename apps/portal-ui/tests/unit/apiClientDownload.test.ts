import { afterEach, expect, it, vi } from 'vitest';
import { apiClient } from '../../src/api/api-client';

vi.mock('../../src/shared/auth/authSession', () => ({
  getAuthSession: () => ({ user: { id: 'signed-in-user' } }),
}));
vi.mock('../../src/shared/auth/entraAuth', () => ({
  getAccessToken: async () => 'portal-api-token',
}));
vi.mock('../../src/shared/config/apiConfig', () => ({ API_BASE_URL: '/api' }));
vi.mock('../../src/shared/telemetry/appInsights', () => ({
  createRequestCorrelationId: () => 'correlation-id',
  trackApiFailure: vi.fn(),
}));

afterEach(() => vi.unstubAllGlobals());

it('downloads the attachment from the API using the portal bearer token', async () => {
  const disposition = "attachment; filename*=UTF-8''report.pdf";
  const fetch = vi.fn().mockResolvedValue(new Response('blob contents', {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': disposition },
  }));
  vi.stubGlobal('fetch', fetch);
  const path = '/requisitions/12/approval-history/23/attachment';

  const response = await apiClient.getFile(path);

  expect(fetch).toHaveBeenCalledExactlyOnceWith(`/api${path}`, expect.objectContaining({
    method: 'GET',
    headers: expect.objectContaining({ Authorization: 'Bearer portal-api-token' }),
  }));
  expect(response.contentDisposition).toBe(disposition);
  expect(response.blob.type).toBe('application/pdf');
  await expect(response.blob.text()).resolves.toBe('blob contents');
});
