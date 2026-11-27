import type { EntraUserProfile } from '../types';
import { trackApiFailure, trackEntraProfileDiagnostic } from '../telemetry/appInsights';

const profileUrl = 'https://graph.microsoft.com/v1.0/me?$select=id,displayName,mail,userPrincipalName,givenName,surname,department,jobTitle,officeLocation';

function nullableString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

// Use a Graph token, never the portal API token or shared /api Axios client.
export async function getEntraUserProfile(accessToken: string): Promise<EntraUserProfile> {
  let status = 0;
  try {
    const response = await fetch(profileUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(10000),
    });
    status = response.status;
    if (!response.ok) {
      throw new Error(`Microsoft Graph profile request failed (${response.status}). Check Microsoft Graph User.Read permission and consent.`);
    }

    const data: unknown = await response.json();
    if (!data || typeof data !== 'object' || !('id' in data) || typeof data.id !== 'string' || !data.id.trim()) {
      throw new Error('Microsoft Graph returned an invalid user profile.');
    }
    const profile = data as Record<string, unknown>;
    const mappedProfile: EntraUserProfile = {
      entraObjectId: data.id.toLowerCase(),
      displayName: nullableString(profile.displayName),
      email: nullableString(profile.mail),
      userPrincipalName: nullableString(profile.userPrincipalName),
      givenName: nullableString(profile.givenName),
      surname: nullableString(profile.surname),
      department: nullableString(profile.department),
      jobTitle: nullableString(profile.jobTitle),
      officeLocation: nullableString(profile.officeLocation),
    };
    trackEntraProfileDiagnostic(mappedProfile);
    return mappedProfile;
  } catch (error) {
    trackApiFailure({
      source: 'microsoft-graph',
      method: 'GET',
      endpoint: '/v1.0/me',
      status,
      failureType: status === 0 ? 'network' : status >= 400 ? 'http' : 'invalid-response',
    });
    throw error;
  }
}
