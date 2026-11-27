import React, { useEffect, useId, useRef } from 'react';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

const RoleDialog: React.FC<Props> = ({ open, title, onClose, children }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={headingId}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClose={onClose}
      className="role-ui-dialog m-auto max-h-[calc(100svh_-_2rem)] w-[calc(100vw_-_2rem)] max-w-[520px] overflow-y-auto rounded-[3px] border-0 bg-white p-0 text-[#111] shadow-xl backdrop:bg-black/50"
    >
      <div className="flex min-h-12 items-center justify-between gap-4 bg-[#402060] px-3 py-2 text-white">
        <h2 id={headingId} className="m-0 text-base font-semibold">{title}</h2>
        <button type="button" aria-label={`Close ${title}`} onClick={onClose} className="flex size-8 shrink-0 items-center justify-center rounded border-0 bg-transparent p-1 text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" /></svg>
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
};

export default RoleDialog;
