import type { AccountInfo } from '@azure/msal-browser';
import type { UserInfo } from '../types';

interface RoleConfiguration {
  tenantId: string;
  administratorRole: string;
  financeApproverRole: string;
  requesterRole: string;
  requireAppRole: boolean;
}

export function toUserInfo(account: AccountInfo, config: RoleConfiguration): UserInfo {
  const claims = account.idTokenClaims;
  if ((claims?.tid || account.tenantId).toLowerCase() !== config.tenantId.toLowerCase()) {
    throw new Error('Please sign in with an account in the HRUC organisation.');
  }

  const roles = Array.isArray(claims?.roles) ? claims.roles.filter(role => typeof role === 'string') : [];
  const isAdministrator = roles.includes(config.administratorRole);
  const isFinanceApprover = roles.includes(config.financeApproverRole);
  if (config.requireAppRole && !isAdministrator && !isFinanceApprover && !roles.includes(config.requesterRole)) {
    throw new Error('You are not authorized to access the application. Please contact the HRUC administrator.');
  }

  const objectId = claims?.oid || account.localAccountId;
  if (!objectId) throw new Error('Microsoft did not return a user identity. Please sign in again.');

  return {
    id: `${config.tenantId.toLowerCase()}:${objectId.toLowerCase()}`,
    entraObjectId: objectId.toLowerCase(),
    name: account.name || account.username,
    username: account.username,
    role: isAdministrator ? 'Administrator' : isFinanceApprover ? 'FinanceApprover' : 'Requester',
    appRoles: roles,
  };
}
