/**
 * API client for the HRUC Azure Function API.
 *
 * Acquires the current Entra API token for each request. Existing X-User-* headers
 * are retained for backend compatibility; authentication uses the Bearer token.
 *
 * Base URL is read from VITE_API_BASE_URL in .env.development or .env.production.
 * Production settings are included at build time.
 */
import { getAuthSession } from '../shared/auth/authSession';
import { API_BASE_URL } from '../shared/config/apiConfig';
import { createRequestCorrelationId, trackApiFailure } from '../shared/telemetry/appInsights';
 
// ── Error class ──────────────────────────────────────────────────────────────
 
export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly data?: unknown
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}
 
// ── Core request function ────────────────────────────────────────────────────
 
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
 
interface ApiRequestOptions {
  /** Sign-in bootstrap already has an API token; its caller owns sign-in failure handling. */
  accessToken?: string;
  headers?: Record<string, string>;
}

export function getApiErrorMessage(status: number, data: unknown, fallback?: string): string {
  if (status === 401) return 'Your API session could not be authenticated. Please sign in again.';
  const message = data && typeof data === 'object' && 'message' in data && typeof data.message === 'string'
    ? data.message : undefined;
  if (message) return message;
  if (status === 403) return 'You do not have permission to perform this action.';
  if (status === 404) return 'The requested resource was not found.';
  if (status >= 500) return 'The server could not process your request. Please try again.';
  return fallback ?? `Request failed (${status}).`;
}

async function request<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
  options?: ApiRequestOptions,
  readResponse: (response: Response) => Promise<T> = response => response.json(),
): Promise<T> {
  const session = getAuthSession();
  if (!session && options?.accessToken === undefined) {
    throw new ApiClientError(401, 'Authentication required. Please sign in.');
  }

  const token = options?.accessToken ?? await (await import('../shared/auth/entraAuth')).getAccessToken();
  if (!token) throw new ApiClientError(401, 'An API access token is required. Please sign in.');
  if (session && getAuthSession()?.user.id !== session.user.id)
    throw new ApiClientError(401, 'The sign-in session has changed. Please try again.');
 
  const userEmail  = session?.user.email ?? session?.user.username ?? '';
  // Send stable roleCodes from DB (comma-separated for multi-role users).
  // Fall back to user.role (Entra-derived) when no DB roles are present.
  const userRole = session?.user.activeRoleCode
    ?? (session?.user.dbRoles?.length
      ? session.user.dbRoles.map(r => r.roleCode).join(',')
      : (session?.user.role ?? ''));
  const userIdStr  = session?.user.dbUserId != null ? String(session.user.dbUserId) : '';
  const correlationId = options?.headers?.['X-Correlation-ID'] ?? createRequestCorrelationId();
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
 
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        'X-User-Email':   userEmail,
        'X-User-Role':    userRole,
        'X-User-Id':      userIdStr,
        'X-Correlation-ID': correlationId,
        ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...options?.headers,
        Authorization: `Bearer ${token}`,
      },
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    trackApiFailure({ source: 'fetch-api-client', method, endpoint: path, status: 0, failureType: 'network', correlationId });
    throw new ApiClientError(
      0,
      'Network error: unable to reach the API. Check the API address, network access and CORS configuration.'
    );
  }
 
  if (!response.ok) {
    trackApiFailure({ source: 'fetch-api-client', method, endpoint: path, status: response.status, failureType: 'http', correlationId });
    const errorBody = await response.json().catch(() => ({}));
    if (response.status === 401 && options?.accessToken === undefined) {
      const { invalidateSession } = await import('../shared/auth/entraAuth');
      // A late response from an old account must not sign a different account out.
      if (session && getAuthSession()?.user.id === session.user.id) invalidateSession();
    }
    // Do not retry rejected requests. MSAL already renews tokens before sending;
    // 401 returns to sign-in, while 403 and server errors preserve the session.
    throw new ApiClientError(response.status,
      getApiErrorMessage(response.status, errorBody, `Request failed (${response.status} ${response.statusText})`), errorBody);
  }
 
  try {
    return await readResponse(response);
  } catch (error) {
    trackApiFailure({ source: 'fetch-api-client', method, endpoint: path, status: response.status, failureType: 'invalid-response', correlationId });
    throw new ApiClientError(response.status, 'The API returned an invalid response. Please try again.', error);
  }
}
 
// ── Public API client ────────────────────────────────────────────────────────
 
export const apiClient = {
  get:    <T>(path: string, options?: ApiRequestOptions) => request<T>('GET', path, undefined, options),
  getFile: (path: string) => request('GET', path, undefined, undefined, async response => ({
    blob: await response.blob(),
    contentDisposition: response.headers.get('Content-Disposition'),
  })),
  post:   <T>(path: string, body: unknown)     => request<T>('POST',   path, body),
  put:    <T>(path: string, body: unknown)     => request<T>('PUT',    path, body),
  patch:  <T>(path: string, body: unknown)     => request<T>('PATCH',  path, body),
  delete: <T>(path: string)                    => request<T>('DELETE', path),
};
