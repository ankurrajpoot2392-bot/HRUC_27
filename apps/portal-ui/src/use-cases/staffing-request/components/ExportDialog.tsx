import React, { useState, useId } from 'react';
import { staffingRequestApi, EXPORT_HEADERS } from '../api/staffingRequestApi';
import type { RequisitionListParams } from '../../../shared/types';

interface FieldGroup {
  title: string;
  keys: string[];
}

const FIELD_GROUPS: FieldGroup[] = [
  {
    title: 'Request Details',
    keys: ['requestId', 'status', 'submittedDate', 'lastStatusDate', 'requesterName', 'requesterEmail'],
  },
  {
    title: 'Staffing & Position',
    keys: ['staffType', 'jobCategory', 'jobTitle', 'department', 'staffQty', 'hoursPerWeek'],
  },
  {
    title: 'Reason & Establishment',
    keys: ['reason', 'otherReason', 'estNumber', 'estPrefix', 'estPrefixDesc'],
  },
  {
    title: 'Agency Details',
    keys: ['agencyName', 'candidateName', 'agencyFrom', 'agencyTo', 'authorisedBy', 'costCentre', 'hrucCode'],
  },
  {
    title: 'Finance Decision',
    keys: ['approvedFrom', 'approvedTo', 'extensionFrom', 'extensionTo', 'returnReason', 'rejectionReason', 'financeReviewer', 'financeDecision'],
  },
  {
    title: 'Rate Ranges',
    keys: ['agencyRate', 'agencyRateUnit', 'internalRate', 'internalRateUnit'],
  },
  {
    title: 'Other',
    keys: ['comments'],
  },
];

const LABEL_BY_KEY = Object.fromEntries(EXPORT_HEADERS.map(h => [h.key, h.label]));
const FINANCE_ONLY_KEYS = new Set(EXPORT_HEADERS.filter(h => h.financeOnly).map(h => h.key));

interface Props {
  isOpen: boolean;
  onClose: () => void;
  viewMode: 'all' | 'my';
  currentFilters: RequisitionListParams;
  showFinanceFields: boolean;
}

const inputCls = 'h-10 w-full rounded border border-solid border-[#d8ddec] bg-white px-3 text-sm text-[#1a1a2e] focus-visible:outline-2 focus-visible:outline-[#402060]';

const ExportDialog: React.FC<Props> = ({ isOpen, onClose, viewMode, currentFilters, showFinanceFields }) => {
  const dialogId = useId();

  const accessibleKeys = new Set(
    EXPORT_HEADERS
      .filter(h => !h.financeOnly || showFinanceFields)
      .map(h => h.key)
  );

  const visibleGroups = FIELD_GROUPS.map(g => ({
    ...g,
    keys: g.keys.filter(k => accessibleKeys.has(k)),
  })).filter(g => g.keys.length > 0);

  const allKeys = visibleGroups.flatMap(g => g.keys);

  const [selected, setSelected] = useState<Set<string>>(() => new Set(allKeys));
  const [submittedFrom, setSubmittedFrom] = useState('');
  const [submittedTo, setSubmittedTo]     = useState('');
  const [exporting, setExporting]         = useState(false);

  if (!isOpen) return null;

  const toggle = (key: string) =>
    setSelected(prev => { const next = new Set(prev); next.has(key) ? next.delete(key) : next.add(key); return next; });

  const toggleGroup = (keys: string[]) => {
    const allChecked = keys.every(k => selected.has(k));
    setSelected(prev => {
      const next = new Set(prev);
      keys.forEach(k => allChecked ? next.delete(k) : next.add(k));
      return next;
    });
  };

  const selectAll   = () => setSelected(new Set(allKeys));
  const deselectAll = () => setSelected(new Set());

  const buildExportParams = (): RequisitionListParams => ({
    ...currentFilters,
    ...(submittedFrom ? { submittedFrom } : {}),
    ...(submittedTo   ? { submittedTo }   : {}),
  });

  const doExport = async (format: 'csv' | 'excel') => {
    if (selected.size === 0) return;
    setExporting(true);
    try {
      const params = buildExportParams();
      if (format === 'csv') {
        viewMode === 'my'
          ? await staffingRequestApi.exportMyRequestsCsv(params, selected)
          : await staffingRequestApi.exportCsv(params, selected);
      } else {
        viewMode === 'my'
          ? await staffingRequestApi.exportMyRequestsExcel(params, selected)
          : await staffingRequestApi.exportExcel(params, selected);
      }
      onClose();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${dialogId}-title`}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-solid border-[#e8eaf0] px-6 py-4">
          <h2 id={`${dialogId}-title`} className="m-0 text-lg font-semibold text-[#1a1a2e]">Export Report</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-8 items-center justify-center rounded-full text-[#6b7280] hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-[#402060]"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">

          {/* Date range */}
          <section className="mb-6">
            <h3 className="mb-3 text-sm font-semibold text-[#1a1a2e]">Submission Date Range</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-xs font-medium text-[#6b7280]">
                From
                <input
                  type="date"
                  value={submittedFrom}
                  max={submittedTo || undefined}
                  onChange={e => setSubmittedFrom(e.target.value)}
                  className={inputCls}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-[#6b7280]">
                To
                <input
                  type="date"
                  value={submittedTo}
                  min={submittedFrom || undefined}
                  onChange={e => setSubmittedTo(e.target.value)}
                  className={inputCls}
                />
              </label>
            </div>
          </section>

          {/* Field selection */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="m-0 text-sm font-semibold text-[#1a1a2e]">
                Fields to Include
                <span className="ml-2 text-xs font-normal text-[#6b7280]">({selected.size} of {allKeys.length} selected)</span>
              </h3>
              <div className="flex gap-3 text-xs">
                <button type="button" onClick={selectAll}   className="text-[#402060] hover:underline focus-visible:outline-2 focus-visible:outline-[#402060]">Select all</button>
                <button type="button" onClick={deselectAll} className="text-[#402060] hover:underline focus-visible:outline-2 focus-visible:outline-[#402060]">Deselect all</button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {visibleGroups.map(group => {
                const allChecked  = group.keys.every(k => selected.has(k));
                const someChecked = group.keys.some(k => selected.has(k));
                return (
                  <div key={group.title} className="rounded-lg border border-solid border-[#e8eaf0] p-3">
                    <label className="mb-2 flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#402060]">
                      <input
                        type="checkbox"
                        checked={allChecked}
                        ref={el => { if (el) el.indeterminate = someChecked && !allChecked; }}
                        onChange={() => toggleGroup(group.keys)}
                        className="size-3.5 accent-[#402060]"
                      />
                      {group.title}
                    </label>
                    <ul className="m-0 list-none space-y-1.5 pl-0">
                      {group.keys.map(key => (
                        <li key={key}>
                          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#374151]">
                            <input
                              type="checkbox"
                              checked={selected.has(key)}
                              onChange={() => toggle(key)}
                              className="size-3.5 accent-[#402060]"
                            />
                            {LABEL_BY_KEY[key]}
                            {FINANCE_ONLY_KEYS.has(key) && (
                              <span className="rounded bg-[#f3edf8] px-1.5 py-0.5 text-[10px] font-medium text-[#69468f]">Finance</span>
                            )}
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-solid border-[#e8eaf0] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg border border-solid border-[#d8ddec] bg-white px-5 py-2 text-sm font-medium text-[#374151] hover:bg-[#f9fafb] focus-visible:outline-2 focus-visible:outline-[#402060]"
          >
            Cancel
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={selected.size === 0 || exporting}
              onClick={() => void doExport('csv')}
              className="min-h-10 rounded-lg border border-solid border-[#402060] bg-white px-5 py-2 text-sm font-medium text-[#402060] hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-[#402060] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
            <button
              type="button"
              disabled={selected.size === 0 || exporting}
              onClick={() => void doExport('excel')}
              className="min-h-10 rounded-lg bg-[#402060] px-5 py-2 text-sm font-medium text-white hover:bg-[#35134f] focus-visible:outline-2 focus-visible:outline-[#402060] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {exporting ? 'Exporting…' : 'Export Excel'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ExportDialog;
