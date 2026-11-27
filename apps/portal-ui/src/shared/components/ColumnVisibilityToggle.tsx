import React, { useEffect, useId, useRef, useState } from 'react';
import type { Table } from '@tanstack/react-table';

interface Props<T> {
  table: Table<T>;
}

function ColumnVisibilityToggle<T>({ table }: Props<T>) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const columns = table.getAllLeafColumns();
  const visibleCount = table.getVisibleLeafColumns().length;
  const hiddenCount = columns.length - visibleCount;

  useEffect(() => {
    if (!open) return;

    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={container} className="column-visibility relative shrink-0">
      <button
        ref={trigger}
        type="button"
        aria-label="Columns"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(value => !value)}
        className="column-visibility-trigger inline-flex min-h-10 items-center gap-2 rounded-lg border border-solid border-[#d8ddec] bg-white px-3 py-2 text-xs font-medium text-[#402060] hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]"
      >
        <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16M15 4v16" /></svg>
        Columns
        <span aria-label={`${visibleCount} of ${columns.length} columns visible`} title={`${visibleCount} of ${columns.length} columns visible`} className="w-10 shrink-0 rounded bg-[#f3edf8] px-1.5 py-0.5 text-center text-[11px] tabular-nums">{visibleCount}/{columns.length}</span>
        <svg className="size-3 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d={open ? 'm4 10 4-4 4 4' : 'm4 6 4 4 4-4'} /></svg>
      </button>

      {open && (
        <div id={panelId} role="group" aria-label="Visible columns" className="absolute top-full right-0 z-30 mt-2 max-h-[min(24rem,70vh)] w-60 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-solid border-[#d8ddec] bg-white p-2 text-[#1a1a2e] shadow-lg">
          <div className="mb-1 flex items-center justify-between gap-3 border-0 border-b border-solid border-[#e8eaf0] px-2 pb-2 pt-1">
            <span className="text-xs font-semibold">Show columns</span>
            <button type="button" aria-label="Reset columns" onClick={() => table.resetColumnVisibility()} disabled={hiddenCount === 0} className="column-visibility-reset min-h-8 rounded border-0 bg-transparent px-2 py-1 text-xs font-medium text-[#402060] hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-[#402060] disabled:cursor-default disabled:opacity-40">Reset</button>
          </div>
          {columns.map(column => (
            <label key={column.id} className={`column-visibility-option flex min-h-10 items-center gap-3 rounded-lg px-2 py-2 text-sm ${column.getCanHide() ? 'cursor-pointer hover:bg-[#f3edf8]' : 'cursor-default opacity-60'}`}>
              <input type="checkbox" checked={column.getIsVisible()} disabled={!column.getCanHide()} onChange={column.getToggleVisibilityHandler()} className="m-0 size-4 shrink-0 accent-[#402060] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]" />
              <span>{typeof column.columnDef.header === 'string' ? column.columnDef.header : column.id}</span>
              {!column.getCanHide() && <span aria-hidden="true" className="ml-auto text-[10px] text-[#6b7280]">Fixed</span>}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export default ColumnVisibilityToggle;
