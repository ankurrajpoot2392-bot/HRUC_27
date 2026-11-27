import type { StaffingRequest, UserInfo } from '../../shared/types';
 
function hasDbRole(user: UserInfo | null, ...codes: string[]): boolean {
  if (user?.activeRoleCode) {
    return codes.includes(user.activeRoleCode);
  }

  return user?.dbRoles?.some(r => codes.includes(r.roleCode)) ?? false;
}
 
export function getStaffingAccess(user: UserInfo | null) {
  const canViewAllRequests =
    hasDbRole(user, 'ADMINISTRATOR', 'STAFFING_FINANCE_BUSINESS_PARTNER', 'POD_REQUESTER', 'POD_VIEWER' , 'SUPER ADMINISTRATOR') ||
    (!user?.dbRoles?.length && user?.role === 'Administrator');
 
  const isCrossDepartmentRequester = hasDbRole(
    user,
    'STAFFING_CROSSDEPT_REQUESTER'
  );


  const canCreateRequests =
    hasDbRole(user, 'STAFFING_REQUESTER', 'POD_REQUESTER' , 'STAFFING_CROSSDEPT_REQUESTER')  ||
    (!user?.dbRoles?.length && user?.role === 'Requester');

  const canTrackReadStatus = hasDbRole(
      user,
      'STAFFING_FINANCE_BUSINESS_PARTNER'
    );  
 
const canSelectAnyDepartment = isCrossDepartmentRequester;

  return {
    canViewAllRequests,
    canExportRequests: canViewAllRequests,
    canCreateRequests,
     canSelectAnyDepartment,
     canTrackReadStatus
  };
}
 
export function canViewStaffingRequest(user: UserInfo | null, request: StaffingRequest): boolean {
  if (!user) return false;
  // request.requesterId is the Entra OID stored by the API; user.id is "tenantId:oid".
  // Compare against entraObjectId (the raw OID) so the check matches what the API stores.
  const { canViewAllRequests, canCreateRequests } = getStaffingAccess(user);
  return canViewAllRequests ||
    (canCreateRequests && user.entraObjectId != null && request.requesterId === user.entraObjectId);
}
 
 
 
 
