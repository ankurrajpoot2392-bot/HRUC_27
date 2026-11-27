import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import type { ColumnDef } from '@tanstack/react-table';
import type { RequisitionRow } from '../../../../shared/types';
import { formatDate } from '../../../../shared/utils/format';

interface Props {
  rows: RequisitionRow[];
  limit?: number;
  showRequesterName?: boolean;
  canTrackReadStatus?: boolean;

}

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

const RequisitionTable: React.FC<Props> = ({ rows, limit, showRequesterName = false, canTrackReadStatus = false, }) => {
  const navigate = useNavigate();
  const data = useMemo(() => (limit ? rows.slice(0, limit) : rows), [rows, limit]);

  const columns = useMemo<ColumnDef<RequisitionRow>[]>(() => {
    const cols: ColumnDef<RequisitionRow>[] = [
      {
        accessorKey: 'staffingRequestId',
        header: 'Request',
        cell: ({ row }) => (
          <>
            <Link
              to={`/temporary-staffing/requests/${row.original.staffingRequestId}`}
              onClick={e => e.stopPropagation()}
              className="block whitespace-nowrap font-semibold text-[#402060] no-underline hover:underline"
            >
              {row.original.requestNumber}
            </Link>
          </>
        ),
      },
      { accessorKey: 'departmentName',    header: 'Department' },
      { accessorKey: 'reasonName',        header: 'Rationale' },
      { accessorKey: 'staffCategoryName', header: 'Requirement' },
      {
        accessorKey: 'createdUtc',
        header: 'Submitted',
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap text-[#4e5d80]">
            {getValue<string | null>() ? formatDate(getValue<string>()) : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'statusName',
        header: 'Status',
        cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />,
      },
    ];

    if (showRequesterName) {
      cols.splice(1, 0, {
        accessorKey: 'requesterName',
        header: 'Requester',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      });
    }

    return cols;
  }, [showRequesterName, canTrackReadStatus]);

  const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel() });

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-14 text-sm text-[#9ca3af]">
        <svg className="size-8 opacity-40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg>
        <p className="m-0">No requests to show.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[600px] border-collapse text-left text-sm text-[#253354]">
        <thead>
          {table.getHeaderGroups().map(hg => (
            <tr key={hg.id} className="border-b border-solid border-[#f0f0f5]">
              {hg.headers.map(h => (
                <th key={h.id} scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#7b8cad] whitespace-nowrap">
                  {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-[#f5f6fa]">
          {table.getRowModel().rows.map((row, i) => (
            <tr
              key={row.id}
              onClick={() => navigate(`/temporary-staffing/requests/${row.original.staffingRequestId}`)}
              className={`cursor-pointer transition-colors hover:bg-[#f5f3ff] ${i % 2 === 0 ? 'bg-white' : 'bg-[#fafbfc]'}
              ${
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
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default RequisitionTable;
