import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { flexRender, getCoreRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table';
import type { ColumnDef, SortingState, VisibilityState } from '@tanstack/react-table';
import { staffingRequestApi } from '../api/staffingRequestApi';
import { useAuth } from '../../../shared/auth/useAuth';
import type { RequisitionRow, StaffCategoryOption } from '../../../shared/types';
import { getStaffingAccess } from '../staffingAccess';
import { formatDate } from '../../../shared/utils/format';
import SortableColumnHeader from '../../../shared/components/SortableColumnHeader';
import ColumnVisibilityToggle from '../../../shared/components/ColumnVisibilityToggle';
import ExportDialog from '../components/ExportDialog';
 
// ── Status badge ──────────────────────────────────────────────────────────────
 
const STATUS_COLORS: Record<string, string> = {
  submitted:  'bg-[#5ca4ff] text-white',
  approved:   'bg-[#22c55e] text-white',
  rejected:   'bg-[#ef4444] text-white',
  draft:      'bg-[#e5e7eb] text-[#555]',
  processing: 'bg-[#f59e0b] text-white',
  returned:   'bg-[#d97706] text-white',
};
 
const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const cls = STATUS_COLORS[status.toLowerCase()] ?? 'bg-[#5ca4ff] text-white';
  return <span className={`inline-block rounded-md px-3 py-1.5 text-xs font-medium ${cls}`}>{status}</span>;
};
 
// ── Shared control class ──────────────────────────────────────────────────────
 
const filterCls = 'h-10 rounded border border-solid border-[#d8ddec] bg-white px-3 text-xs text-[#555] focus-visible:outline-2 focus-visible:outline-[#402060]';
 
// ── Pagination helper ─────────────────────────────────────────────────────────
 
function getPageNumbers(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | '…')[] = [1];
  if (current > 3) pages.push('…');
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) pages.push(p);
  if (current < total - 2) pages.push('…');
  pages.push(total);
  return pages;
}
 
// ── Component ─────────────────────────────────────────────────────────────────
 
const RequestsPage: React.FC<{ viewMode?: 'my' }> = ({ viewMode }) => {
  const { user } = useAuth();

const {
  canViewAllRequests: rawCanViewAll,
  canExportRequests,
  canCreateRequests,
  canTrackReadStatus
} = getStaffingAccess(user);

const [exportDialogOpen, setExportDialogOpen] = useState(false);

  const canViewAllRequests = viewMode === 'my' ? false : rawCanViewAll;
  const navigate  = useNavigate();
  const location  = useLocation();
  const scopeKey  = JSON.stringify([user?.id, user?.role]);
 
  // ── Highlight newly created row ─────────────────────────────────────────────
  const [highlightId, setHighlightId] = useState<number | null>(null);
 
  useEffect(() => {
    const newId = (location.state as { newId?: number } | null)?.newId;
    if (!newId) return;
    setHighlightId(newId);
    window.history.replaceState({}, '', window.location.pathname);
    const timer = setTimeout(() => setHighlightId(null), 6_000);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
 
  // ── Data state ──────────────────────────────────────────────────────────────
  const [rows, setRows]        = useState<RequisitionRow[]>([]);
  const [totalCount, setTotal] = useState(0);
  const [loading, setLoading]  = useState(true);
  const [error, setError]      = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
 
  // ── Staff category options (for Type dropdown) ───────────────────────────────
  const [staffCategories, setStaffCategories] = useState<StaffCategoryOption[]>([]);
 
  useEffect(() => {
    staffingRequestApi.getStaffCategories()
      .then(setStaffCategories)
      .catch(() => { /* non-fatal — dropdown falls back to empty */ });
  }, []);
 
  // ── Filter state ────────────────────────────────────────────────────────────
  // Pending: bound to dropdowns — not applied until "Filter" button is clicked
  const [pendingDateFilter,      setPendingDateFilter]      = useState('');
  const [pendingStaffCategoryId, setPendingStaffCategoryId] = useState('');
  // Applied: actually sent to the API (drives fetch)
  const [dateFilter,      setDateFilter]      = useState('');
  const [staffCategoryId, setStaffCategoryId] = useState('');  // '' = all
  const [searchInput,     setSearchInput]     = useState('');   // immediate (controlled input)
  const [debouncedSearch, setDebouncedSearch] = useState('');   // delayed (triggers fetch)
 
  // Debounce the search input by 400ms
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);
 
  // ── Pagination state ────────────────────────────────────────────────────────
  const [page,     setPage]     = useState(1);
  const [pageSize, setPageSize] = useState(10);
 
  // Reset to page 1 whenever any filter changes
  useEffect(() => { setPage(1); }, [dateFilter, staffCategoryId, debouncedSearch, pageSize]);
 
  // ── Server fetch ─────────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
 
    const params = {
      page,
      pageSize,
      dateFilter:      dateFilter      || undefined,
      staffCategoryId: staffCategoryId ? Number(staffCategoryId) : undefined,
      search:          debouncedSearch || undefined,
    };
 
    const req = canViewAllRequests
      ? staffingRequestApi.getAll(params)
      : staffingRequestApi.getMyRequisitions(params);
 
    req
      .then(result => {
        if (!cancelled) {
          setRows(result.items);
          setTotal(result.totalCount);
        }
      })
      .catch(err => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load requests.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
 
    return () => { cancelled = true; };
  }, [scopeKey, canViewAllRequests, page, pageSize, dateFilter, staffCategoryId, debouncedSearch]);
 
  // ── Derived pagination values ───────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const firstItem  = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem   = Math.min(page * pageSize, totalCount);
 
// Applied to the API → shows "— filtered" label and drives empty-state message
  const hasActiveFilters  = !!dateFilter || !!staffCategoryId || !!searchInput;
  // Pending differs from applied → enables Filter button
  const hasPendingChanges = pendingDateFilter !== dateFilter || pendingStaffCategoryId !== staffCategoryId;
  // Any selection (pending or applied) → enables Clear button
  const hasAnyFilter = hasActiveFilters || !!pendingDateFilter || !!pendingStaffCategoryId;
 
  const applyFilters = useCallback(() => {
    setDateFilter(pendingDateFilter);
    setStaffCategoryId(pendingStaffCategoryId);
    // page resets automatically via the useEffect below
  }, [pendingDateFilter, pendingStaffCategoryId]);
 
  const clearFilters = useCallback(() => {
    setPendingDateFilter('');
    setPendingStaffCategoryId('');
    setDateFilter('');
    setStaffCategoryId('');
    setSearchInput('');
    setDebouncedSearch('');
  }, []);
 
  // ── Current filter params (passed to export) ─────────────────────────────────
  const filterParamsRef = useRef({
    dateFilter:      dateFilter      || undefined,
    staffCategoryId: staffCategoryId ? Number(staffCategoryId) : undefined,
    search:          debouncedSearch || undefined,
  });
  filterParamsRef.current = {
    dateFilter:      dateFilter      || undefined,
    staffCategoryId: staffCategoryId ? Number(staffCategoryId) : undefined,
    search:          debouncedSearch || undefined,
  };
 
  // ── TanStack table columns ──────────────────────────────────────────────────
  const columns = useMemo<ColumnDef<RequisitionRow>[]>(() => {
    const cols: ColumnDef<RequisitionRow>[] = [
      {
        id: 'request',
        enableHiding: false,
        accessorFn: row => row.requestNumber ?? `TSR-${String(row.staffingRequestId).padStart(5, '0')}`,
        sortingFn: 'alphanumeric',
        header: 'Request',
        cell: ({ row }) => (
          <>
            <Link
              to={`/temporary-staffing/requests/${row.original.staffingRequestId}`}
              onClick={e => e.stopPropagation()}
              className="block whitespace-nowrap font-semibold text-[#402060] no-underline hover:underline"
            >
              {row.original.requestNumber ?? `TSR-${String(row.original.staffingRequestId).padStart(5, '0')}`}
            </Link>
          </>
        ),
      },
      { accessorKey: 'departmentName',    header: 'Department' },
      { accessorKey: 'reasonName',        header: 'Rationale' },
      { accessorKey: 'staffCategoryName', header: 'Requirement' },
      {
        id: 'createdUtc',
        // Sort the displayed timestamp, not the formatted day/month text.
        accessorFn: row => {
          const timestamp = row.createdUtc ? Date.parse(row.createdUtc) : NaN;
          return Number.isFinite(timestamp) ? timestamp : undefined;
        },
        sortingFn: 'basic',
        sortDescFirst: true,
        header: 'Submitted',
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-[#4e5d80]">
            {row.original.createdUtc ? formatDate(row.original.createdUtc) : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'statusName',
        header: 'Status',
        cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />,
      },
      {
        id: 'actions',
        enableHiding: false,
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <Link
            to={`/temporary-staffing/requests/${row.original.staffingRequestId}`}
            onClick={event => event.stopPropagation()}
            aria-label={`View request ${row.original.requestNumber ?? row.original.staffingRequestId}`}
            title="View request"
            className="request-view-link inline-flex size-9 items-center justify-center rounded-lg border border-solid border-[#d8ddec] bg-white text-[#402060] no-underline hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]"
          >
            <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
          </Link>
        ),
      },
    ];
 
    if (canViewAllRequests) {
      cols.splice(1, 0, {
        id: 'requesterName',
        accessorFn: row => row.requesterName || undefined,
        header: 'Requester',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      });
    }
 
    return cols;
  }, [canViewAllRequests]);
 
  // Client sorting is limited to the fetched page. Server pagination/filtering
  // and export parameters stay unchanged until API sorting is supported.
  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getRowId: row => String(row.staffingRequestId),
    defaultColumn: { sortingFn: 'text', sortDescFirst: false, sortUndefined: 'last' },
    enableMultiSort: false,
  });
 
 return (
    <>
    <section aria-labelledby="requests-heading" className="request-grid">
      {/* ── Page header ── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 id="requests-heading" className="m-0 text-[22px] font-semibold leading-tight text-[#1a1a2e]">
          {canViewAllRequests ? 'All Staffing Requests' : 'My Staffing Requests'}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          {(canExportRequests || viewMode === 'my') && (
            <button
              type="button"
              onClick={() => setExportDialogOpen(true)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-solid border-[#402060] bg-white px-4 py-2 text-sm font-medium text-[#402060] hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-[#402060]"
            >
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Export Report
            </button>
          )}
          {canCreateRequests && (
            <Link
              to="/temporary-staffing/new"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#402060] px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-[#35134f] focus-visible:outline-2 focus-visible:outline-[#402060]"
            >
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3v18M3 12h18"/></svg>
              New Staffing Request
            </Link>
          )}
        </div>
      </div>
 
      {/* ── Filter bar ── */}
      <div className="mt-8 mb-4 flex flex-wrap items-center justify-end gap-3 text-xs text-[#666] 2xl:mt-[50px] 2xl:gap-5">
          <label className="flex items-center gap-2">
          Date:
          <select
            value={pendingDateFilter}
            onChange={e => setPendingDateFilter(e.target.value)}
            className={filterCls}
          >
            <option value="">All Dates</option>
            <option value="today">Today</option>
            <option value="this_week">This Week</option>
            <option value="this_month">This Month</option>
            <option value="last_3_months">Last 3 Months</option>
          </select>
        </label>
 
        <label className="flex items-center gap-2">
          Type:
          <select
            value={pendingStaffCategoryId}
            onChange={e => setPendingStaffCategoryId(e.target.value)}
            className={filterCls}
          >
            <option value="">All</option>
            {staffCategories.map(sc => (
              <option key={sc.staffCategoryId} value={String(sc.staffCategoryId)}>
                {sc.staffCategoryName}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={applyFilters}
          disabled={!hasPendingChanges}
          className="h-10 rounded border-0 bg-[#402060] px-4 text-xs font-medium text-white focus-visible:outline-2 focus-visible:outline-[#402060] disabled:cursor-default disabled:opacity-40"
        >
          Filter
        </button>
        <button
          type="button"
          onClick={clearFilters}
          disabled={!hasActiveFilters}
          className="h-10 rounded border-0 bg-[#e2efff] px-4 text-xs font-medium text-[#1682ff] focus-visible:outline-2 focus-visible:outline-[#402060] disabled:cursor-default disabled:opacity-40"
        >
          Clear
        </button>
 
        <label className="relative min-w-0 w-full sm:w-[240px] 2xl:w-[280px]">
          <span className="sr-only">Search requests</span>
          <svg className="absolute top-3 left-3 size-4 text-[#555]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg>
          <input
            type="search"
            placeholder="Search"
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            className={`${filterCls} w-full bg-[#f0f0f5] pl-8`}
          />
        </label>
        <ColumnVisibilityToggle table={table} />
      </div>
 
      {/* ── Result count ── */}
      {!loading && !error && (
        <div className="mb-3 grid items-center gap-2 text-xs text-[#6b7280] sm:grid-cols-[minmax(0,1fr)_auto]">
          <p className="m-0">
          {totalCount === 0
            ? 'No requests'
            : `Showing ${firstItem}–${lastItem} of ${totalCount} ${totalCount === 1 ? 'request' : 'requests'}`}
          {hasActiveFilters ? ' — filtered' : ''}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {totalCount > rows.length && <span>Column sorting applies to this page</span>}
            <button type="button" onClick={() => setSorting([])} disabled={sorting.length === 0} className="request-grid-clear min-h-8 rounded border-0 bg-transparent px-2 py-1 text-xs font-medium text-[#402060] underline underline-offset-2 hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-[#402060] disabled:cursor-default disabled:opacity-40">Clear sorting</button>
          </div>
        </div>
      )}
 
      {/* ── Table ── */}
      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-solid border-[#ededed] bg-white py-20 text-sm text-[#888]">Loading requests…</div>
      ) : error ? (
        <div className="rounded-xl border border-solid border-[#fca5a5] bg-[#fef2f2] px-5 py-4 text-sm text-[#b91c1c]" role="alert">{error}</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-solid border-[#e8eaf0] bg-white shadow-sm">
          <table className={`w-full ${table.getVisibleLeafColumns().length > 4 ? 'min-w-[700px]' : 'min-w-0'} border-collapse text-left text-sm text-[#253354]`}>
            <thead className="bg-[#f9fafb]">
              {table.getHeaderGroups().map(hg => (
                <tr key={hg.id} className="border-b border-solid border-[#f0f0f5]">
                  {hg.headers.map(h => (
                    <th key={h.id} scope="col" aria-sort={h.column.getCanSort() ? h.column.getIsSorted() === 'asc' ? 'ascending' : h.column.getIsSorted() === 'desc' ? 'descending' : 'none' : undefined} className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wide text-[#7b8cad] whitespace-nowrap">
                      {h.isPlaceholder ? null : (
                        <SortableColumnHeader column={h.column} label={String(h.column.columnDef.header)}>
                          {flexRender(h.column.columnDef.header, h.getContext())}
                        </SortableColumnHeader>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[#f5f6fa]">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={table.getVisibleLeafColumns().length} className="px-4 py-16 text-center text-sm text-[#9ca3af]">
                    {hasActiveFilters ? 'No requests match the current filters.' : 'No requests to show yet.'}
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row, i) => (
                  <tr
                    key={row.id}
                    onClick={() => navigate(`/temporary-staffing/requests/${row.original.staffingRequestId}`)}
                    className={`cursor-pointer hover:bg-[#f5f3ff] ${
                      row.original.staffingRequestId === highlightId
                        ? 'bg-[#fef9c3]'
                        : i % 2 === 0 ? 'bg-white' : 'bg-[#fafbfc]'
                        } ${
                        canTrackReadStatus && !row.original.isRead
                          ? 'font-bold'
                          : 'font-normal'
                    }`}
                  >
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id} className="px-4 py-3">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
 
          {/* ── Pagination bar ── */}
          {totalCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f0f5] px-4 py-3">
              {/* Left: per-page selector */}
              <div className="flex items-center gap-2 text-xs text-[#6b7280]">
                <span>Rows per page:</span>
                <select
                  aria-label="Rows per page"
                  value={pageSize}
                  onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}
                  className="h-8 rounded border border-solid border-[#d8ddec] bg-white px-2 text-xs text-[#555] focus-visible:outline-2 focus-visible:outline-[#402060]"
                >
                  {[10, 25, 50].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
 
              {/* Right: page navigation */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  aria-label="Previous page"
                  className="flex h-8 w-8 items-center justify-center rounded border border-solid border-[#d8ddec] bg-white text-[#555] disabled:cursor-default disabled:opacity-40 hover:not-disabled:bg-[#f5f5ff] focus-visible:outline-2 focus-visible:outline-[#402060]"
                >
                  <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
                </button>
 
                {getPageNumbers(page, totalPages).map((p, i) =>
                  p === '…' ? (
                    <span key={`ellipsis-${i}`} className="flex h-8 w-8 items-center justify-center text-xs text-[#9ca3af]">…</span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      aria-current={p === page ? 'page' : undefined}
                      className={`flex h-8 w-8 items-center justify-center rounded border border-solid text-xs font-medium focus-visible:outline-2 focus-visible:outline-[#402060] ${
                        p === page
                          ? 'border-[#402060] bg-[#402060] text-white'
                          : 'border-[#d8ddec] bg-white text-[#555] hover:bg-[#f5f5ff]'
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}
 
                <button
                  type="button"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  aria-label="Next page"
                  className="flex h-8 w-8 items-center justify-center rounded border border-solid border-[#d8ddec] bg-white text-[#555] disabled:cursor-default disabled:opacity-40 hover:not-disabled:bg-[#f5f5ff] focus-visible:outline-2 focus-visible:outline-[#402060]"
                >
                  <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>

    {exportDialogOpen && (
      <ExportDialog
        isOpen={exportDialogOpen}
        onClose={() => setExportDialogOpen(false)}
        viewMode={viewMode === 'my' ? 'my' : 'all'}
        currentFilters={filterParamsRef.current}
        showFinanceFields={canExportRequests}
      />
    )}
    </>
  );
};
 
export default RequestsPage;
