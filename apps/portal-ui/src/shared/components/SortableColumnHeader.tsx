import React from 'react';
import type { Column } from '@tanstack/react-table';

interface Props<T> {
  column: Column<T, unknown>;
  label: string;
  children: React.ReactNode;
}

function SortableColumnHeader<T>({ column, label, children }: Props<T>) {
  if (!column.getCanSort()) return <>{children}</>;

  const direction = column.getIsSorted();
  const next = column.getNextSortingOrder();
  const action = next === false ? 'clear sorting' : `sort ${next === 'asc' ? 'ascending' : 'descending'}`;

  return (
    <button
      type="button"
      onClick={column.getToggleSortingHandler()}
      aria-label={`${label}: ${action}`}
      title={`${label}: ${action}`}
      data-sorted={direction || undefined}
      className="request-grid-sort -mx-2 -my-1 inline-flex min-h-10 items-center gap-2 rounded-lg border-0 bg-transparent px-2 py-2 text-left text-inherit uppercase tracking-wide hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]"
    >
      {children}
      <svg className="size-4 shrink-0" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 15V4m-3 3 3-3 3 3" className={direction === 'desc' ? 'opacity-30' : ''} />
        <path d="M14 5v11m-3-3 3 3 3-3" className={direction === 'asc' ? 'opacity-30' : ''} />
      </svg>
    </button>
  );
}

export default SortableColumnHeader;
