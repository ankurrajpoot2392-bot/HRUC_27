const clientId = import.meta.env.VITE_ENTRA_CLIENT_ID || '8b4d7b77-8479-4ac2-aa88-55faedc7fbb6';
const tenantId = import.meta.env.VITE_ENTRA_TENANT_ID || 'd09920b6-7504-4433-8c2c-33102485a01d';
const apiScope = import.meta.env.VITE_API_SCOPE?.trim() || import.meta.env.VITE_ENTRA_SCOPE?.trim()
  || `api://${clientId}/access_as_user`;

export const entraConfig = {
  clientId,
  tenantId,
  authority: import.meta.env.VITE_ENTRA_AUTHORITY || `https://login.microsoftonline.com/${tenantId}`,
  scopes: [apiScope],
  // Graph and the application API require separate access tokens.
  graphScopes: ['https://graph.microsoft.com/User.Read'],
  redirectUri: import.meta.env.VITE_ENTRA_REDIRECT_URI || new URL('auth-redirect.html', window.location.origin).href,
  postLogoutRedirectUri: window.location.origin + '/login',
  administratorRole: import.meta.env.VITE_ENTRA_ADMIN_ROLE || 'Administrator',
  financeApproverRole: import.meta.env.VITE_ENTRA_FINANCE_APPROVER_ROLE || 'FinanceApprover',
  requesterRole: import.meta.env.VITE_ENTRA_REQUESTER_ROLE || 'Requester',
  requireAppRole: import.meta.env.VITE_ENTRA_REQUIRE_APP_ROLE === 'true',
};
