import React, { useId, useRef, useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { activateAuthRole } from '../auth/authSession';
import RoleDialog from './RoleDialog';

interface Props {
  currentRoleLabel: string;
}

const RoleSwitcher: React.FC<Props> = ({ currentRoleLabel }) => {
  const { user } = useAuth();

  const roles = user?.dbRoles?.map(role => ({
    id: role.roleCode,
    label: role.roleName,
  })) ?? [];

  const currentRole = roles.find(
    role => role.id === user?.activeRoleCode
  );

  const selectId = useId();
  const select = useRef<HTMLSelectElement>(null);

  const [pendingRoleId, setPendingRoleId] = useState<string | null>(null);

  const pendingRole = roles.find(role => role.id === pendingRoleId);

  const closeConfirmation = () => setPendingRoleId(null);

  if (roles.length < 2) return null;

  return (
    <div className="role-ui-switcher min-w-0 basis-full sm:w-[220px] sm:basis-auto sm:shrink-0">

      <label className="sr-only" htmlFor={selectId}>
        Switch role
      </label>

      <select
        ref={select}
        id={selectId}
        aria-label="Switch role"
        value={currentRole?.id ?? ''}
        onChange={event => {
          if (event.target.value !== currentRole?.id) {
            setPendingRoleId(event.target.value);
          }
        }}
        className="role-ui-select h-10 w-full min-w-0 rounded-none border-0 border-b border-solid border-[#d1d5db] bg-white px-2 text-sm text-[#374151]"
      >
        {!currentRole && (
          <option value="" disabled>
            {currentRoleLabel || 'Select role'}
          </option>
        )}

        {roles.map(role => (
          <option key={role.id} value={role.id}>
            {role.label}
          </option>
        ))}
      </select>

      <RoleDialog
        open={!!pendingRole}
        title="Switch Role"
        onClose={() => {
          closeConfirmation();
          select.current?.focus();
        }}
      >
        <p className="mt-0 mb-3 text-sm text-[#111]">
          Are you sure you want to switch your current role?
        </p>

        <p className="m-0 text-sm text-[#606060]">
          {currentRole?.label ?? currentRoleLabel}
          {' → '}
          {pendingRole?.label}
        </p>

        <div className="mt-6 flex flex-wrap justify-end gap-2">

          <button
            type="button"
            onClick={() => {
              if (pendingRole) {
                activateAuthRole(pendingRole.id);
              }

              closeConfirmation();
            }}
            className="role-ui-primary min-h-10 rounded-[5px] border border-solid border-[#402060] bg-[#402060] px-3 py-2 text-sm font-medium text-white"
          >
            Confirm
          </button>

          <button
            type="button"
            onClick={closeConfirmation}
            className="role-ui-secondary min-h-10 rounded-[5px] border border-solid border-[#402060] bg-white px-3 py-2 text-sm font-medium text-[#402060]"
          >
            Cancel
          </button>

        </div>
      </RoleDialog>

    </div>
  );
};

export default RoleSwitcher;