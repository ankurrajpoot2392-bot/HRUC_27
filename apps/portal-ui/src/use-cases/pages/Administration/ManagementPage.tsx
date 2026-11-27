import React, { useMemo, useState } from 'react';
import { flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table';
import type { CellContext, ColumnDef, SortingState } from '@tanstack/react-table';
import ColumnVisibilityToggle from '../../../shared/components/ColumnVisibilityToggle';
import SortableColumnHeader from '../../../shared/components/SortableColumnHeader';
import { MANAGEMENT_PAGES } from './managementData';
import type { ManagementKind, ManagementRecord } from './managementData';
import ManagementDialog from './ManagementDialog';
import type { ManagementAction } from './ManagementDialog';
import { useUserRoleManagement } from './useUserRoleManagement';

const EditIcon = () => <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14z"/></svg>;
const DeleteIcon = () => <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/></svg>;
const pageButton = 'min-h-10 rounded border border-solid border-[#d8ddec] bg-white px-3 py-2 text-xs font-medium text-[#402060] hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060] disabled:cursor-default disabled:opacity-40';

// Only User Role Management loads and saves real data through the API; the other screens still use sample data.
const ManagementPage: React.FC<{ kind: ManagementKind }> = ({ kind }) => {
  const live = useUserRoleManagement(kind === 'user-roles');
  const definition = live.definition ?? MANAGEMENT_PAGES[kind];
  const rows = live.enabled ? live.rows : definition.rows;
  const [action, setAction] = useState<ManagementAction | null>(null);
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const columns = useMemo<ColumnDef<ManagementRecord>[]>(() => [
    ...definition.columns.map((field, index) => ({
      id: field.label,
      accessorFn: (row: ManagementRecord) => {
        const value = row[field.key];
        if (typeof value === 'boolean') return value ? 'Active' : 'Inactive';
        return Array.isArray(value) ? value.join(', ') : value;
      },
      header: field.label,
      enableHiding: index !== 0,
      cell: ({ row, getValue }: CellContext<ManagementRecord, unknown>) => {
        if (field.key === 'status' || field.key === 'isActive') return <span className={`inline-flex items-center gap-2 ${getValue() === 'Active' ? 'text-[#059669]' : 'text-[#b91c1c]'}`}><span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true"/>{String(getValue())}</span>;
        if (field.key === 'assignedRoles') return <div className="flex flex-wrap gap-1.5">{(row.original[field.key] as string[]).map(role => <span key={role} className="rounded bg-[#f3edf8] px-2 py-1 text-xs font-medium text-[#402060]">{role}</span>)}</div>;
        return <span className={field.key === 'email' ? 'text-xs' : ''}>{String(getValue() ?? '—')}</span>;
      },
    })),
    {
      id: 'Action', header: 'Action', enableSorting: false, enableHiding: false,
      cell: ({ row }) => <div className="flex items-center gap-2">
        <button type="button" onClick={() => setAction({ mode: 'edit', record: row.original })} aria-label={`Edit ${row.original.name}`} className="flex size-10 shrink-0 items-center justify-center rounded-md border border-solid border-[#7fa8ff] bg-transparent text-[#5c96ff] hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-[#402060]"><EditIcon /></button>
        <button type="button" onClick={() => setAction({ mode: 'delete', record: row.original })} aria-label={`Delete ${row.original.name}`} className="flex size-10 shrink-0 items-center justify-center rounded-md border border-solid border-red-400 bg-transparent text-red-500 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-500"><DeleteIcon /></button>
      </div>,
    },
  ], [definition]);
  const table = useReactTable({
    data: rows, columns, getRowId: row => row.id,
    state: { globalFilter: search, sorting }, onGlobalFilterChange: setSearch, onSortingChange: setSorting,
    globalFilterFn: 'includesString', initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
    getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(),
  });
  const count = table.getFilteredRowModel().rows.length;
  const { pageIndex, pageSize } = table.getState().pagination;
  const first = count ? pageIndex * pageSize + 1 : 0;
  const last = Math.min((pageIndex + 1) * pageSize, count);

  return (
    <section aria-labelledby="management-page-title" className="min-w-0 text-[#253354]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 id="management-page-title" className="m-0 text-[22px] leading-snug font-semibold text-[#111]">{definition.title}</h1>
        <button type="button" onClick={() => setAction({ mode: 'add' })} className="inline-flex min-h-11 items-center gap-2 rounded-md border-0 bg-[#402060] px-4 py-3 text-sm font-medium text-white hover:bg-[#35134f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]"><svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M12 3v18M3 12h18"/></svg>{definition.addLabel}</button>
      </div>
      <div className="mt-8 mb-4 flex flex-wrap items-center justify-end gap-3 2xl:mt-[50px]">
        <ColumnVisibilityToggle table={table} />
        <label className="relative w-full sm:w-[280px]">
          <span className="sr-only">Search {definition.title.toLowerCase()}</span>
          <svg className="pointer-events-none absolute top-3 left-3 size-4 text-[#555]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg>
          <input type="search" placeholder="Search" value={search} onChange={event => setSearch(event.target.value)} className="h-10 w-full rounded border border-solid border-[#d8ddec] bg-[#f0f0f5] pr-3 pl-9 text-sm text-[#555] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]" />
        </label>
      </div>
      {live.enabled && live.loading && <p role="status" className="mt-0 mb-3 text-sm text-[#606060]">Loading...</p>}
      {live.enabled && live.error && <div role="alert" className="mt-0 mb-3 flex flex-wrap items-center justify-between gap-3 rounded border border-solid border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700"><span>{live.error}</span><button type="button" onClick={() => void live.reload()} className={pageButton}>Try again</button></div>}
      <div className="overflow-x-auto rounded border border-solid border-[#ededed] bg-white" role="region" aria-label={`${definition.title} table`} tabIndex={0}>
        <table className={`w-full border-collapse text-left text-sm ${definition.columns.length > 3 ? 'min-w-[840px]' : 'min-w-[620px]'}`}>
          <caption className="sr-only">{definition.title} — sample records</caption>
          <thead className="text-sm text-[#4e5d80]">{table.getHeaderGroups().map(group => <tr key={group.id}>{group.headers.map(header => <th key={header.id} scope="col" aria-sort={header.column.getIsSorted() === 'asc' ? 'ascending' : header.column.getIsSorted() === 'desc' ? 'descending' : undefined} className={`px-3 py-3 font-semibold ${header.column.id === 'Action' ? 'w-[110px]' : ''}`}><SortableColumnHeader column={header.column} label={String(header.column.columnDef.header)}>{flexRender(header.column.columnDef.header, header.getContext())}</SortableColumnHeader></th>)}</tr>)}</thead>
          <tbody>{table.getRowModel().rows.map(row => <tr key={row.id} className="h-[61px] odd:bg-[#f7f9fa] even:bg-white">{row.getVisibleCells().map(cell => <td key={cell.id} className="max-w-[300px] px-3 py-3 break-words">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}</tbody>
        </table>
        {!count && !(live.enabled && live.loading) && <div className="px-4 py-12 text-center text-sm text-[#606060]" role="status"><p className="mt-0">No matching records found.</p><button type="button" onClick={() => setSearch('')} className={pageButton}>Clear search</button></div>}
      </div>
      <footer className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#606060]">
        <span aria-live="polite">Showing {first}–{last} of {count} records</span>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">Rows per page<select value={pageSize} onChange={event => table.setPageSize(Number(event.target.value))} className="min-h-10 rounded border border-solid border-[#d8ddec] bg-white px-2 py-2 text-xs text-[#374151] focus-visible:outline-2 focus-visible:outline-[#402060]">{[5, 10, 25, 50].map(size => <option key={size}>{size}</option>)}</select></label>
          <span>Page {pageIndex + 1} of {Math.max(1, table.getPageCount())}</span>
          <button type="button" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} className={pageButton}>Previous</button>
          <button type="button" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} className={pageButton}>Next</button>
        </div>
      </footer>
      {action && <ManagementDialog definition={definition} action={action} onClose={() => setAction(null)} onSubmit={live.submit} />}
    </section>
  );
};

export default ManagementPage;
