import React, { useEffect, useId, useState } from 'react';
import type { FinanceDecisionCode, StatusOption } from '../../../shared/types';
import { staffingRequestApi } from '../api/staffingRequestApi';

const controlClass = 'request-control box-border min-h-11 w-full min-w-0 rounded-lg border border-solid border-[#d8ddec] bg-white px-3 py-2.5 text-sm text-[#1a1a2e] outline-none focus-visible:border-[#69468f] focus-visible:ring-2 focus-visible:ring-[#ddd6fe]';
const labelClass   = 'mb-2 block text-sm font-medium text-[#1a1a2e]';

interface Props {
  requestId: number;
  onDecisionRecorded: () => void;
  requesterStartDate: string | null;
  requesterEndDate: string | null;
  /** When true, only Extension Approved / Extension Rejected options are shown. */
  isExtensionDecision?: boolean;
}

/** Map StatusCode from the DB to the FinanceDecisionCode expected by the API. */
function toDecisionCode(statusCode: string): FinanceDecisionCode | '' {
  switch (statusCode.toUpperCase()) {
    case 'APPROVED':      case 'APPROVE':        return 'APPROVE';
    case 'RETURNED':      case 'RETURN':         return 'RETURN';
    case 'REJECTED':      case 'REJECT':         return 'REJECT';
    case 'OUTOFBUDGET':   case 'OUT_OF_BUDGET':  return 'OUT_OF_BUDGET';
    case 'EXTNSAPPROVED': case 'EXTNS_APPROVE':  return 'EXTNS_APPROVE';
    case 'EXTNSREJECTED': case 'EXTNS_REJECT':   return 'EXTNS_REJECT';
    default:                                     return '';
  }
}

const EXTENSION_CODES = new Set(['EXTNSAPPROVED', 'EXTNSREJECTED']);
const STANDARD_CODES  = new Set(['APPROVED', 'RETURNED', 'REJECTED', 'OUTOFBUDGET']);

const RequestActionPanel: React.FC<Props> = ({
  requestId,
  onDecisionRecorded,
  requesterStartDate,
  requesterEndDate,
  isExtensionDecision = false,
}) => {
  const id = useId();

  const [allStatuses, setAllStatuses] = useState<StatusOption[]>([]);
  const [statusCode,  setStatusCode]  = useState('');
  const [financeNote, setFinanceNote] = useState('');
  const [reason,      setReason]      = useState('');
  const [fromDate,    setFromDate]    = useState('');
  const [toDate,      setToDate]      = useState('');
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');

  useEffect(() => {
    staffingRequestApi.getFinanceStatuses()
      .then(setAllStatuses)
      .catch(() => setAllStatuses([]));
  }, []);

  // Filter statuses based on context
  const statuses = allStatuses.filter(s =>
    isExtensionDecision
      ? EXTENSION_CODES.has(s.statusCode.toUpperCase())
      : STANDARD_CODES.has(s.statusCode.toUpperCase())
  );

  const action      = toDecisionCode(statusCode);
  const needsReason = action === 'RETURN' || action === 'REJECT' || action === 'EXTNS_REJECT';
  const needsDates  = action === 'APPROVE' || action === 'EXTNS_APPROVE';
  const reasonLabel = action === 'REJECT' || action === 'EXTNS_REJECT' ? 'Rejection reason' : 'Return reason';

  const handleStatusChange = (code: string) => {
    setStatusCode(code);
    setReason('');
    setError('');
    const dec = toDecisionCode(code);
    if (dec === 'APPROVE' || dec === 'EXTNS_APPROVE') {
      setFromDate(requesterStartDate?.split('T')[0] ?? '');
      setToDate(requesterEndDate?.split('T')[0] ?? '');
    } else {
      setFromDate('');
      setToDate('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!action) { setError('Please select a decision.'); return; }
    if (needsDates) {
      if (!fromDate) { setError('Approved From Date is required.'); return; }
      if (!toDate)   { setError('Approved To Date is required.'); return; }
      if (toDate < fromDate) { setError('Approved To Date must not be earlier than Approved From Date.'); return; }
    }
    if (needsReason && !reason.trim()) {
      setError(`${reasonLabel} is required.`); return;
    }

    setLoading(true);
    try {
      await staffingRequestApi.recordFinanceDecision(requestId, {
        decisionCode:     action,
        financeNote:      financeNote.trim() || undefined,
        decisionReason:   needsReason ? reason.trim() : undefined,
        approvedFromDate: needsDates ? fromDate : undefined,
        approvedToDate:   needsDates ? toDate   : undefined,
      });
      onDecisionRecorded();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit decision. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const panelTitle = isExtensionDecision ? 'Extension Decision' : 'Finance Review Decision';

  return (
    <section aria-labelledby={`${id}-heading`} className="request-panel request-action-panel rounded-xl border border-solid border-[#e8eaf0] bg-white p-4 sm:p-5">
      <h2 id={`${id}-heading`} className="mt-0 mb-5 flex items-center gap-3 text-lg font-semibold text-[#1a1a2e]">
        <svg className="size-5 shrink-0 text-[#402060]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 4H5v17h14V4h-4M9 2h6v5H9zM8 13l3 3 5-6" /></svg>
        {panelTitle}
      </h2>

      <form onSubmit={handleSubmit} noValidate>

        {/* Decision selector + conditional date fields */}
        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-3">
          <div className="min-w-0">
            <label htmlFor={`${id}-action`} className={labelClass}>
              Decision <span className="text-[#e53e3e]">*</span>
            </label>
            <select
              id={`${id}-action`}
              required
              value={statusCode}
              onChange={e => handleStatusChange(e.currentTarget.value)}
              className={controlClass}
            >
              <option value="" disabled>Select decision…</option>
              {statuses.map(s => (
                <option key={s.statusId} value={s.statusCode}>{s.statusName}</option>
              ))}
            </select>
          </div>

          {needsDates && (
            <>
              <div className="min-w-0">
                <label htmlFor={`${id}-from`} className={labelClass}>
                  {isExtensionDecision ? 'Extension from date' : 'Approved from date'} <span className="text-[#e53e3e]">*</span>
                </label>
                <input
                  id={`${id}-from`}
                  type="date"
                  required
                  value={fromDate}
                  onChange={e => { setFromDate(e.target.value); setError(''); }}
                  className={controlClass}
                />
              </div>
              <div className="min-w-0">
                <label htmlFor={`${id}-to`} className={labelClass}>
                  {isExtensionDecision ? 'Extension to date' : 'Approved to date'} <span className="text-[#e53e3e]">*</span>
                </label>
                <input
                  id={`${id}-to`}
                  type="date"
                  required
                  min={fromDate || undefined}
                  value={toDate}
                  onChange={e => { setToDate(e.target.value); setError(''); }}
                  className={controlClass}
                />
              </div>
            </>
          )}
        </div>

        {/* Return / Rejection reason */}
        {needsReason && (
          <div className="mt-5">
            <label htmlFor={`${id}-reason`} className={labelClass}>
              {reasonLabel} <span className="text-[#e53e3e]">*</span>
            </label>
            <textarea
              key={statusCode}
              id={`${id}-reason`}
              required
              rows={4}
              value={reason}
              onChange={e => { setReason(e.target.value); setError(''); }}
              placeholder={`Enter ${reasonLabel.toLowerCase()}…`}
              className={`${controlClass} block resize-y leading-relaxed`}
            />
          </div>
        )}

        {/* Out-of-budget note */}
        {action === 'OUT_OF_BUDGET' && (
          <div className="mt-4 rounded-lg border border-solid border-[#fcd34d] bg-[#fffbeb] px-4 py-3 text-sm text-[#92400e]">
            The request status will be updated to <strong>Awaiting Business Justification</strong>. The requester will need to complete a Business Justification form and email it to you for offline review. Once approved offline, the requester will resubmit the request.
          </div>
        )}

        {/* Error */}
        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-solid border-[#fca5a5] bg-[#fef2f2] px-4 py-3 text-sm text-[#b91c1c]">
            {error}
          </div>
        )}

        <div className="mt-5 flex justify-end border-0 border-t border-solid border-[#e8eaf0] pt-4">
          <button
            type="submit"
            disabled={!action || loading}
            className="request-primary-button min-h-11 w-full rounded-lg border-0 bg-[#402060] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#35134f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#69468f] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {loading ? 'Submitting…' : 'Submit Decision'}
          </button>
        </div>
      </form>
    </section>
  );
};

export default RequestActionPanel;
