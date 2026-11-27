/**
 * Database profile lookup through the shared authenticated API client.
 *
 * Sign-in supplies its API token directly to avoid re-entering MSAL while the
 * application profile is still being established.
 */
import type { UserDetailRow, UserRole } from '../shared/types';
import { apiClient } from './api-client';
import { createRequestCorrelationId, trackApiFailure } from '../shared/telemetry/appInsights';
 
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}
 
export async function fetchUserDetail(email: string, accessToken?: string): Promise<UserDetailRow[]> {
  if (!email) return [];
  const correlationId = createRequestCorrelationId();
  const json = await apiClient.get<ApiResponse<UserDetailRow[]>>('/users/detail', {
    accessToken, headers: { 'X-User-Email': email, 'X-Correlation-ID': correlationId },
  });
  if (json?.success && Array.isArray(json.data)) return json.data;
  trackApiFailure({ source: 'user-detail', method: 'GET', endpoint: '/users/detail', status: 200,
    failureType: 'invalid-response', level: 'warning', correlationId });
  throw new Error(json?.message ?? 'Your application profile could not be loaded. Please try again.');
}
 
export function mapDbRole(
  role: any | null | undefined
): any | null {
  console.log('mapDbRole', role);
 
  if (!role?.roleCode) return null;
 
  switch (role.roleCode) {
    case 'STAFFING_REQUESTER':
    case 'STAFFING_FINANCE_BUSINESS_PARTNER':
    case 'POD_REQUESTER':
    case 'POD_VIEWER':
    case 'ADMINISTRATOR':
      return role.roleName;
 
    default:
      return null;
  }
}
/**
 * Returns the role-based default landing path after login.
 * Respects an explicit redirect destination if one exists.
 */
export function getLandingPage(role: UserRole, from: string): string {
  // If the user was originally heading somewhere specific, honour that.
  if (from && from !== '/' && from !== '/applications') return from;
  // All roles land on the application dashboard.
  return '/applications';
}
 
 