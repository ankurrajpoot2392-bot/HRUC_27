import React, { useEffect, useMemo, useRef, useState } from 'react';
import { flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import ColumnVisibilityToggle from '../../../shared/components/ColumnVisibilityToggle';
import ReedRateCardEditor from './ReedRateCardEditor';
import { formatRateRange, SAMPLE_REED_RATE_CARDS } from './reedRateCardData';
import type { ReedRateCard } from './reedRateCardData';
const button = 'inline-flex min-h-11 items-center justify-center gap-3 rounded border border-solid px-[18px] py-[11px] text-sm font-medium leading-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--request-focus,#402060)] disabled:cursor-default disabled:opacity-45';
const primaryButton = button + ' border-[#402060] bg-[#402060] text-white hover:bg-[#35134f]';
const secondaryButton = button + ' border-[#69468f] bg-white text-[#402060] hover:bg-[#f3edf8]';
const rowAction = 'flex size-11 shrink-0 items-center justify-center rounded-[5px] border border-solid bg-white p-1.5 hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--request-focus,#402060)] sm:size-9';

const EditIcon = () => <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 4 5 5M4 20l5-1L21 7a2.8 2.8 0 0 0-4-4L4 16z" /></svg>;
const DeactivateIcon = () => <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m3 3 18 18" /></svg>;

const DeactivateRateCard: React.FC<{ record: ReedRateCard; onCancel: () => void; onConfirm: () => void }> = ({ record, onCancel, onConfirm }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); };
  }, []);
  return <dialog ref={dialog} className="m-auto max-h-[calc(100svh_-_32px)] w-[calc(100vw_-_32px)] max-w-[480px] overflow-y-auto rounded-[5px] border-0 bg-white p-0 text-[#111] shadow-2xl backdrop:bg-black/45" aria-labelledby="reed-deactivate-title" onCancel={onCancel}>
    <header className="flex min-h-16 items-center justify-between gap-4 bg-[#402060] px-4 py-3 text-white sm:px-6"><h2 id="reed-deactivate-title" className="m-0 text-lg leading-normal font-semibold">Deactivate Rate Card</h2><button type="button" className="flex size-9 shrink-0 items-center justify-center rounded border-0 bg-transparent p-1.5 text-2xl text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" aria-label="Close deactivate confirmation" onClick={onCancel}>×</button></header>
    <div className="p-6 wrap-anywhere">
      <p className="mt-0">Are you sure you want to deactivate <strong>{record.jobTitle}</strong>?</p>
      <p className="text-[#606060]">The rate card will remain in this list with an Inactive status.</p>
      <footer className="mt-6 flex flex-wrap justify-end gap-3"><button type="button" autoFocus className={secondaryButton} onClick={onCancel}>Cancel</button><button type="button" className={primaryButton} onClick={onConfirm}>Deactivate</button></footer>
    </div>
  </dialog>;
};

// UI-only sample interactions. Reload restores fixtures; no API, auth or request changes.
const ReedRateCardPage: React.FC = () => {
  const [records, setRecords] = useState<ReedRateCard[]>(() => SAMPLE_REED_RATE_CARDS.map(record => ({ ...record })));
  const [editor, setEditor] = useState<{ record?: ReedRateCard } | null>(null);
  const [deactivating, setDeactivating] = useState<ReedRateCard | null>(null);
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [notice, setNotice] = useState('');
  const returnFocusId = useRef('reed-add');
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (!editor && !deactivating && restoreFocus.current) {
      (document.getElementById(returnFocusId.current) ?? document.getElementById('reed-add'))?.focus({ preventScroll: true });
      restoreFocus.current = false;
    }
  }, [editor, deactivating]);

  const closeEditor = () => { restoreFocus.current = true; setEditor(null); };
  const closeDeactivate = () => { restoreFocus.current = true; setDeactivating(null); };

  const columns = useMemo<ColumnDef<ReedRateCard>[]>(() => [
    { id: 'jobTitle', header: 'Reed job title', accessorKey: 'jobTitle', enableHiding: false,
      cell: ({ row }) => <div className="flex flex-col gap-[5px]"><span>{row.original.jobTitle}</span><span className="text-[#606060]">{row.original.jobGroup}</span></div> },
    { id: 'jobCategory', header: 'Job category', accessorKey: 'jobCategory' },
    { id: 'agencyRate', header: 'Agency rate', accessorFn: row => row.agencyMinimum,
      cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{formatRateRange(row.original.agencyMinimum, row.original.agencyMaximum, row.original.agencyUnit)}</span> },
    { id: 'internalRate', header: 'Internal benchmark', accessorFn: row => row.internalMinimum,
      cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{formatRateRange(row.original.internalMinimum, row.original.internalMaximum, row.original.internalUnit)}</span> },
    { id: 'status', header: 'Status', accessorFn: row => row.isActive ? 'Active' : 'Inactive',
      cell: ({ row }) => <span className={`inline-flex items-center gap-2 whitespace-nowrap ${row.original.isActive ? 'text-[#059669]' : 'text-[#606060]'}`} data-active={row.original.isActive}><span aria-hidden="true">•</span>{row.original.isActive ? 'Active' : 'Inactive'}</span> },
    { id: 'action', header: 'Action', enableSorting: false, enableHiding: false,
      cell: ({ row }) => <div className="flex items-center gap-2.5 sm:gap-2">
        <button id={`reed-edit-${row.id}`} type="button" className={`${rowAction} border-[#7fa8ff] text-[#5c96ff]`} title={`Edit ${row.original.jobTitle}`} aria-label={`Edit ${row.original.jobTitle}`} onClick={() => { returnFocusId.current = `reed-edit-${row.id}`; setNotice(''); setEditor({ record: row.original }); }}><EditIcon /></button>
        {row.original.isActive && <button id={`reed-deactivate-${row.id}`} type="button" className={`${rowAction} border-[#d8ddec] text-[#402060]`} title={`Deactivate ${row.original.jobTitle}`} aria-label={`Deactivate ${row.original.jobTitle}`} onClick={() => { returnFocusId.current = `reed-edit-${row.id}`; setDeactivating(row.original); }}><DeactivateIcon /></button>}
      </div> },
  ], []);

  const table = useReactTable({
    data: records, columns, getRowId: row => row.id,
    state: { globalFilter: search, sorting }, onGlobalFilterChange: setSearch, onSortingChange: setSorting,
    globalFilterFn: row => [row.original.jobTitle, row.original.jobCategory, row.original.jobGroup,
      formatRateRange(row.original.agencyMinimum, row.original.agencyMaximum, row.original.agencyUnit),
      formatRateRange(row.original.internalMinimum, row.original.internalMaximum, row.original.internalUnit),
      row.original.isActive ? 'Active' : 'Inactive'].some(value => value.toLowerCase().includes(search.trim().toLowerCase())),
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
    getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(),
  });
  const count = table.getFilteredRowModel().rows.length;
  const { pageIndex, pageSize } = table.getState().pagination;

  return <div className="-m-4 min-h-[calc(100svh_-_85px)] min-w-0 bg-[var(--bg)] px-4 py-7 text-[#111] xl:-m-6 xl:px-6 xl:py-[34px] 2xl:-m-[30px] 2xl:px-[34px] 2xl:py-9">
    {editor ? <ReedRateCardEditor record={editor.record} onCancel={closeEditor} onSave={record => {
      setRecords(previous => editor.record ? previous.map(item => item.id === record.id ? record : item) : [...previous, record]);
      setNotice(`Rate card ${editor.record ? 'updated' : 'added'}.`);
      setSearch(''); table.setPageIndex(0); closeEditor();
    }} /> : <section aria-labelledby="reed-list-title">
      <div className="flex flex-wrap items-start justify-between gap-4 sm:items-center">
        <h1 id="reed-list-title" className="m-0 text-lg leading-normal font-semibold">Reed Rate Card</h1>
        <button id="reed-add" type="button" className={`${primaryButton} max-sm:w-full`} onClick={() => { returnFocusId.current = 'reed-add'; setNotice(''); setEditor({}); }}><svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>Add Rate Card</button>
      </div>
      <div className="min-h-8 pt-3 text-[13px] text-[#059669]" role="status">{notice}</div>
      <div className="mt-5 mb-[18px] flex flex-wrap items-center justify-end gap-3 sm:mt-[46px] sm:mb-7 2xl:mt-[78px]">
        <ColumnVisibilityToggle table={table} />
        <label className="relative flex w-full max-w-full items-center sm:w-[280px]"><span className="sr-only">Search Reed rate cards</span><svg className="pointer-events-none absolute left-3 size-4 text-[#606060]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" /></svg><input className="min-h-[42px] w-full min-w-0 rounded border border-solid border-[#d8ddec] bg-[#f0f0f5] py-[9px] pr-3 pl-9 text-sm text-[#374151] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--request-focus,#402060)]" type="search" placeholder="Search" value={search} onChange={event => setSearch(event.target.value)} /></label>
      </div>
      <div className="overflow-x-auto rounded border border-solid border-[#d8ddec] bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--request-focus,#402060)]" role="region" aria-label="Reed rate cards table" tabIndex={0}>
        <table className="w-full min-w-[1030px] border-collapse text-left text-sm">
          <caption className="sr-only">Reed rate card sample records</caption>
          <thead className="bg-white text-[#402060]">{table.getHeaderGroups().map(group => <tr key={group.id}>{group.headers.map(header => <th className={`border-0 border-b border-solid border-[#d8ddec] px-[18px] py-4 font-medium ${header.column.id === 'action' ? 'w-[122px]' : ''}`} key={header.id} scope="col" aria-sort={header.column.getIsSorted() === 'asc' ? 'ascending' : header.column.getIsSorted() === 'desc' ? 'descending' : undefined}>
            {header.column.getCanSort() ? <button type="button" className="inline-flex items-center gap-2 border-0 bg-transparent px-0 py-1.5 text-left text-sm font-medium text-inherit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--request-focus,#402060)]" onClick={header.column.getToggleSortingHandler()} aria-label={`${header.column.columnDef.header}: ${header.column.getNextSortingOrder() === false ? 'clear sorting' : `sort ${header.column.getNextSortingOrder() === 'asc' ? 'ascending' : 'descending'}`}`}>
              {flexRender(header.column.columnDef.header, header.getContext())}<span className="text-xs text-[#606060]" aria-hidden="true">{header.column.getIsSorted() === 'asc' ? '↑' : header.column.getIsSorted() === 'desc' ? '↓' : '↕'}</span>
            </button> : flexRender(header.column.columnDef.header, header.getContext())}
          </th>)}</tr>)}</thead>
          <tbody>{table.getRowModel().rows.map(row => <tr key={row.id} className="odd:bg-[#f7f9fa] even:bg-white">{row.getVisibleCells().map(cell => <td key={cell.id} className="max-w-[340px] px-[18px] py-[22px] align-middle wrap-anywhere">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}</tbody>
        </table>
        {!count && <div className="px-4 py-8 text-center text-[#606060]"><p>No matching rate cards found.</p><button type="button" className={secondaryButton} onClick={() => setSearch('')}>Clear search</button></div>}
      </div>
      <footer className="mt-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#606060]">
        <span>{count ? pageIndex * pageSize + 1 : 0}–{Math.min((pageIndex + 1) * pageSize, count)} of {count} records</span>
        <div className="flex flex-wrap items-center gap-3"><label className="inline-flex items-center gap-2">Rows per page <select className="min-h-10 rounded border border-solid border-[#d8ddec] bg-white p-1.5 text-xs text-[#374151] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--request-focus,#402060)] [[data-theme=dark]_&]:[color-scheme:dark]" value={pageSize} onChange={event => table.setPageSize(Number(event.target.value))}>{[5, 10, 25, 50].map(size => <option key={size}>{size}</option>)}</select></label><span>Page {pageIndex + 1} of {Math.max(1, table.getPageCount())}</span><button type="button" className={`${secondaryButton} min-h-10 px-3 py-2 text-xs`} onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Previous</button><button type="button" className={`${secondaryButton} min-h-10 px-3 py-2 text-xs`} onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Next</button></div>
      </footer>
    </section>}
    {deactivating && <DeactivateRateCard record={deactivating} onCancel={closeDeactivate} onConfirm={() => {
      setRecords(previous => previous.map(record => record.id === deactivating.id ? { ...record, isActive: false } : record));
      setNotice(`${deactivating.jobTitle} deactivated.`); closeDeactivate();
    }} />}
  </div>;
};

export default ReedRateCardPage;
