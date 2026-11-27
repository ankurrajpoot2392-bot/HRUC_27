/**
 * Administrator managed user role assignments (DIB-154).
 * All calls need an Application Administrator; the API checks this on every request.
 */
import { apiClient } from './api-client';

export interface AssignedRoleDto { roleId: number; roleCode: string; roleName: string; }

export interface UserRoleAssignmentDto {
  principalId: number;
  principalType: string;
  name: string;
  email: string;
  isActive: boolean;
  roles: AssignedRoleDto[];
}

export interface RoleOptionDto { roleId: number; roleCode: string; roleName: string; description?: string; }

export interface PrincipalOptionDto { principalId: number; principalType: string; email: string; displayName: string; }

export interface UserRoleOptionsDto { roles: RoleOptionDto[]; principals: PrincipalOptionDto[]; }

interface ApiResponse<T> { success: boolean; data?: T; message?: string; }

async function unwrap<T>(request: Promise<ApiResponse<T>>): Promise<T> {
  const response = await request;
  if (!response.success || response.data === undefined) {
    throw new Error(response.message ?? 'The request failed. Please try again.');
  }
  return response.data;
}

/** Users and groups that have at least one role, with their roles. */
export const fetchUserRoles = () =>
  unwrap(apiClient.get<ApiResponse<UserRoleAssignmentDto[]>>('/user-roles'));

/** Roles an administrator can assign, and users who have no role yet. */
export const fetchUserRoleOptions = () =>
  unwrap(apiClient.get<ApiResponse<UserRoleOptionsDto>>('/user-roles/options'));

/** Replaces the user's roles with exactly these roles. */
export const saveUserRoles = (principalId: number, roleIds: number[]) =>
  unwrap(apiClient.put<ApiResponse<{ principalId: number }>>(`/user-roles/${principalId}`, { roleIds }));

/** Removes every role from the user. */
export const removeUserRoles = (principalId: number) =>
  unwrap(apiClient.delete<ApiResponse<{ principalId: number }>>(`/user-roles/${principalId}`));
