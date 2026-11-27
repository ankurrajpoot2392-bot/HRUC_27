import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../shared/auth/useAuth';
import { fetchUserRoleOptions, fetchUserRoles, removeUserRoles, saveUserRoles } from '../../../api/userRoleApi';
import type { UserRoleAssignmentDto, UserRoleOptionsDto } from '../../../api/userRoleApi';
import { MANAGEMENT_PAGES } from './managementData';
import type { ManagementDefinition, ManagementRecord } from './managementData';
import type { ManagementAction } from './ManagementDialog';

export interface UserRoleManagement {
  /** False for every screen except User Role Management, which keeps using its sample data. */
  enabled: boolean;
  definition?: ManagementDefinition;
  rows: ManagementRecord[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  /** Saves or removes roles through the API, then reloads the table. Throws a readable message on failure. */
  submit?: (action: ManagementAction, values: ManagementRecord) => Promise<void>;
}

const EMPTY_OPTIONS: UserRoleOptionsDto = { roles: [], principals: [] };

/** One table row. `assignedRoles` are role names for the table; `roleIds` are ids for the form. */
export function mapAssignmentToRecord(assignment: UserRoleAssignmentDto): ManagementRecord {
  return {
    id: String(assignment.principalId),
    name: assignment.name,
    email: assignment.email,
    status: assignment.isActive ? 'Active' : 'Inactive',
    assignedRoles: assignment.roles.map(role => role.roleName),
    roleIds: assignment.roles.map(role => String(role.roleId)),
  };
}

/** The sample screen settings, with the form filled from the real roles and users. */
export function buildUserRoleDefinition(options: UserRoleOptionsDto): ManagementDefinition {
  return {
    ...MANAGEMENT_PAGES['user-roles'],
    rows: [],
    deleteMessage: 'Remove all roles from {name}? They will have no access until roles are assigned again.',
    deleteLabel: 'Remove roles',
    fields: [
      {
        key: 'principalId', label: 'User / Group', type: 'select', showOn: 'add',
        options: options.principals.map(person => ({ value: String(person.principalId), label: `${person.displayName} (${person.email})` })),
      },
      { key: 'name', label: 'User / Group', showOn: 'edit', readOnly: true },
      { key: 'email', label: 'User Email ID', type: 'email', showOn: 'edit', readOnly: true },
      {
        key: 'roleIds', label: 'Application Roles', type: 'multi-select',
        options: options.roles.map(role => ({ value: String(role.roleId), label: role.roleName })),
      },
      { key: 'status', label: 'Status', showOn: 'edit', readOnly: true },
    ],
  };
}

export async function submitUserRoleAction(action: ManagementAction, values: ManagementRecord): Promise<void> {
  if (action.mode === 'delete') {
    await removeUserRoles(Number(action.record?.id));
    return;
  }

  const principalId = Number(action.mode === 'add' ? values.principalId : action.record?.id);
  if (!Number.isInteger(principalId) || principalId <= 0) throw new Error('Select a user or group.');

  const roleIds = (Array.isArray(values.roleIds) ? values.roleIds : []).map(Number);
  if (roleIds.length === 0) throw new Error('Select at least one role.');

  await saveUserRoles(principalId, roleIds);
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'Something went wrong. Please try again.';
}

export function useUserRoleManagement(enabled: boolean): UserRoleManagement {
  const [rows, setRows] = useState<ManagementRecord[]>([]);
  const [options, setOptions] = useState<UserRoleOptionsDto>(EMPTY_OPTIONS);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  // The sign-in session is restored after the page opens. Calling the API before it is ready gives
  // "Authentication required", so we wait until sign-in has finished.
  const { user, isLoading: authLoading } = useAuth();
  const signedIn = !authLoading && user !== null;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [assignments, loadedOptions] = await Promise.all([fetchUserRoles(), fetchUserRoleOptions()]);
      setRows(assignments.map(mapAssignmentToRecord));
      setOptions(loadedOptions);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled && signedIn) void load();
  }, [enabled, signedIn, load]);

  const submit = useCallback(async (action: ManagementAction, values: ManagementRecord) => {
    await submitUserRoleAction(action, values);
    await load();
  }, [load]);

  const definition = useMemo(() => (enabled ? buildUserRoleDefinition(options) : undefined), [enabled, options]);

  return { enabled, definition, rows, loading: loading || (enabled && authLoading), error, reload: load, submit: enabled ? submit : undefined };
}
