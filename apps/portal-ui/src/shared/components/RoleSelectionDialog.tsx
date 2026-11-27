import React, { useEffect, useId, useState } from 'react';
import type { RoleOption } from '../roles/roleUiStore';
import RoleDialog from './RoleDialog';

interface Props {
  open: boolean;
  roles: readonly RoleOption[];
  selectedRoleId?: string | null;
  onProceed: (roleId: string) => void;
  onClose: () => void;
}

const RoleSelectionDialog: React.FC<Props> = ({ open, roles, selectedRoleId, onProceed, onClose }) => {
  const [choice, setChoice] = useState(selectedRoleId ?? '');
  const groupName = useId();
  const validChoice = roles.some(role => role.id === choice);
  useEffect(() => {
    if (open) setChoice(selectedRoleId ?? '');
  }, [open, selectedRoleId]);

  return (
    <RoleDialog open={open} title="Select Role" onClose={onClose}>
      <p className="mt-0 mb-4 text-sm text-[#111]">Choose your role to continue.</p>
      <fieldset className="m-0 flex min-w-0 flex-wrap gap-x-6 gap-y-3 border-0 p-0">
        <legend className="sr-only">Available roles</legend>
        {roles.map(role => (
          <label key={role.id} className="role-ui-choice flex min-h-10 cursor-pointer items-center gap-2 text-sm text-[#111]">
            <input type="radio" name={groupName} value={role.id} checked={choice === role.id} onChange={() => setChoice(role.id)} className="m-0 size-5 shrink-0 accent-[#402060] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]" />
            {role.label}
          </label>
        ))}
      </fieldset>
      <div className="mt-5 flex justify-end">
        <button type="button" disabled={!validChoice} onClick={() => { if (validChoice) onProceed(choice); }} className="role-ui-primary min-h-10 rounded-[5px] border border-solid border-[#402060] bg-[#402060] px-3 py-2 text-sm font-medium text-white hover:bg-[#35134f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060] disabled:cursor-not-allowed disabled:opacity-50">Proceed</button>
      </div>
    </RoleDialog>
  );
};

export default RoleSelectionDialog;
