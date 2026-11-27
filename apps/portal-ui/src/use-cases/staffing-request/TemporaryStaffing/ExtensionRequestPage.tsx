import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { staffingRequestApi } from '../api/staffingRequestApi';
import type { StaffingRequestDetail } from '../../../shared/types';
import { ApiClientError } from '../../../api/api-client';
import { formatDateShort } from '../../../shared/utils/format';

const disabledCls = 'mt-1.5 flex h-11 w-full min-w-0 items-center overflow-hidden rounded-lg border border-solid border-[#d1d5db] bg-[#f9fafb] px-3 text-sm text-[#6b7280]';
const controlCls  = 'mt-1.5 h-11 w-full min-w-0 rounded-lg border border-solid border-[#d1d5db] bg-white px-3 text-sm text-[#374151] transition-colors focus-visible:border-[#402060] focus-visible:outline-2 focus-visible:outline-[#402060]';
const labelCls    = 'block text-sm font-medium text-[#374151]';

function dateOnly(v: string | null | undefined): string {
  return v ? v.split('T')[0] : '';
}

const DisabledField: React.FC<{ label: string; value?: string | number | null; className?: string }> = ({
  label, value, className = '',
}) => (
  <div className={className}>
    <label className={labelCls}>{label}</label>
    <div className={disabledCls}><span className="truncate">{value ?? '—'}</span></div>
  </div>
);

const ExtensionRequestPage: React.FC = () => {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [request,   setRequest]   = useState<StaffingRequestDetail | null>(null);
  const [loading,   setLoading]   = useState(true);
  const [notFound,  setNotFound]  = useState(false);
  const [loadError, setLoadError] = useState('');

  const [extFromDate,  setExtFromDate]  = useState('');
  const [extToDate,    setExtToDate]    = useState('');
  const [submitting,   setSubmitting]   = useState(false);
  const [submitError,  setSubmitError]  = useState('');
  const [submitted,    setSubmitted]    = useState(false);

  useEffect(() => {
    const reqId = Number(id);
    if (!reqId) { setNotFound(true); setLoading(false); return; }
    staffingRequestApi.getById(reqId)
      .then(data => { setRequest(data); setLoading(false); })
      .catch(err => {
        setLoading(false);
        if (err instanceof ApiClientError && err.status === 404) setNotFound(true);
        else setLoadError(err instanceof Error ? err.message : 'The request could not be loaded.');
      });
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!extFromDate) { setSubmitError('Extension From Date is required.'); return; }
    if (!extToDate)   { setSubmitError('Extension To Date is required.'); return; }
    if (extToDate < extFromDate) { setSubmitError('Extension To Date must not be earlier than Extension From Date.'); return; }
    setSubmitting(true);
    try {
      await staffingRequestApi.submitExtension(Number(id), {
        extensionFromDate: extFromDate,
        extensionToDate:   extToDate,
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit extension. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20 text-sm text-[#888]">Loading request…</div>;
  }

  if (notFound || !request) {
    return (
      <div role="alert" className="flex flex-col items-center justify-center gap-4 rounded-xl border border-solid border-[#e8eaf0] bg-white py-20 text-center shadow-sm">
        <svg className="size-10 text-[#d1d5db]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
        <div>
          <h3 className="m-0 text-base font-semibold text-[#253354]">{loadError ? 'Unable to load request' : 'Request not found'}</h3>
          <p className="mt-1 mb-0 text-sm text-[#6b7280]">{loadError || 'This request does not exist or you do not have permission to view it.'}</p>
        </div>
        <button type="button" onClick={() => navigate(-1)} className="rounded-lg bg-[#402060] px-5 py-2 text-sm font-semibold text-white hover:bg-[#35134f]">
          Go back
        </button>
      </div>
    );
  }

  if (submitted) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center py-16" aria-labelledby="success-heading">
        <div className="w-full max-w-lg rounded-2xl border border-solid border-[#bbf7d0] bg-white p-8 shadow-[0_4px_24px_rgba(0,0,0,0.07)] text-center">
          <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-[#dcfce7]">
            <svg className="size-8 text-[#16a34a]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="m5 12 5 5L20 7" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <h1 id="success-heading" className="mt-0 mb-2 text-xl font-semibold text-[#1a1a2e]">Extension Request Submitted</h1>
          <p className="mb-6 text-sm text-[#6b7280]">Your extension request has been submitted and is awaiting finance review.</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => navigate(`/temporary-staffing/requests/${id}`)}
              className="min-h-[46px] rounded-lg bg-[#402060] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#35134f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]"
            >
              Back to Request
            </button>
            <button
              type="button"
              onClick={() => navigate('/temporary-staffing/requests')}
              className="min-h-[46px] rounded-lg border border-solid border-[#69468f] bg-white px-6 py-2.5 text-sm font-medium text-[#402060] transition-colors hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]"
            >
              View All Requests
            </button>
          </div>
        </div>
      </section>
    );
  }

  const number      = request.legacyRequestId ?? `TSR-${String(request.staffingRequestId).padStart(5, '0')}`;
  const costCentre  = request.locationCode ? `${request.costCode}-${request.locationCode}` : request.costCode;
  const jobCategory = request.jobGroup ? `${request.positionName} - ${request.jobGroup}` : request.positionName;

  return (
    <section className="flex flex-1 flex-col" aria-labelledby="form-heading">
      <h1 id="form-heading" className="mt-0 mb-1 text-[22px] font-semibold leading-tight text-[#1a1a2e]">
        Submit Extension Request
      </h1>
      <p className="mt-0 mb-6 text-sm text-[#6b7280]">
        Request {number} · All existing fields are shown for reference and cannot be changed.
      </p>

      <div className="mb-5 flex items-start gap-3 rounded-xl border border-solid border-[#bfdbfe] bg-[#eff6ff] px-4 py-3 text-sm text-[#1d4ed8]">
        <svg className="mt-0.5 size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
        <p className="m-0">
          This request was <strong>approved</strong> for the period{' '}
          {request.historyApprovedFrom ? formatDateShort(request.historyApprovedFrom) : '—'} to{' '}
          {request.historyApprovedTo   ? formatDateShort(request.historyApprovedTo)   : '—'}.
          {' '}Enter the new extension dates in Section 3 below.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate>

        {/* ══ Section 1: Request Context ══ */}
        <h2 className="mt-0 mb-3 text-base font-semibold text-[#374151]">1.) Request Context</h2>
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 rounded-xl border border-solid border-[#e5e7eb] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] sm:grid-cols-2 xl:grid-cols-4 2xl:gap-x-10 2xl:p-7">
          <DisabledField label="Department / School" value={request.departmentName} />
          <DisabledField label="Cost Centre" value={costCentre} />
          <DisabledField label="Staffing Requirement / Type" value={request.staffCategoryName} />
          <DisabledField label="Reason for Agency Cover" value={request.reasonName} />
          <DisabledField className="sm:col-span-2" label="Establishment Number" value={request.establishmentNumber} />
          <DisabledField label="Job Category" value={jobCategory} />
        </div>

        {/* ══ Section 2: Agency Details ══ */}
        <h2 className="mt-7 mb-3 text-base font-semibold text-[#374151]">2.) Agency Details</h2>
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 rounded-xl border border-solid border-[#e5e7eb] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] sm:grid-cols-2 xl:grid-cols-4 2xl:gap-x-10 2xl:p-7">
          <DisabledField label="Job Title of Required Agency Postholder" value={request.jobTitle} />
          <DisabledField label="Existing Candidate Name" value={request.candidateName} />
          <DisabledField label="Hours per Week" value={request.weeklyHours != null ? String(request.weeklyHours) : null} />
          <DisabledField label="Staff Quantity" value={String(request.jobCount)} />
          <DisabledField label="Agency Name" value={request.agencyName} />
          <DisabledField label="Agency Required From Date" value={dateOnly(request.startDate)} />
          <DisabledField label="Agency Required To Date"   value={dateOnly(request.endDate)} />
          <DisabledField className="sm:col-span-2" label="Authorised by Head of School / Service" value={request.authorisedBy ?? request.managerName} />
        </div>

        {/* ══ Section 3: Extension Dates ══ */}
        <h2 className="mt-7 mb-3 text-base font-semibold text-[#374151]">3.) Extension Dates</h2>
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 rounded-xl border border-solid border-[#bbf7d0] bg-[#f0fdf4] p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] sm:grid-cols-2 2xl:gap-x-10 2xl:p-7">
          <div>
            <label htmlFor="ext-from" className={labelCls}>
              Extension From Date <span className="text-[#e53e3e]">*</span>
            </label>
            <input
              id="ext-from"
              type="date"
              required
              value={extFromDate}
              onChange={e => { setExtFromDate(e.target.value); setSubmitError(''); }}
              className={controlCls}
            />
          </div>
          <div>
            <label htmlFor="ext-to" className={labelCls}>
              Extension To Date <span className="text-[#e53e3e]">*</span>
            </label>
            <input
              id="ext-to"
              type="date"
              required
              min={extFromDate || undefined}
              value={extToDate}
              onChange={e => { setExtToDate(e.target.value); setSubmitError(''); }}
              className={controlCls}
            />
          </div>
        </div>

        {submitError && (
          <div role="alert" className="mt-5 rounded-xl border border-solid border-[#fca5a5] bg-[#fef2f2] px-4 py-3 text-sm text-[#b91c1c]">
            {submitError}
          </div>
        )}

        <div className="mt-auto flex flex-wrap justify-end gap-3 pt-8 pb-4 2xl:pb-10">
          <button
            type="button"
            onClick={() => navigate(`/temporary-staffing/requests/${id}`)}
            className="min-h-[46px] min-w-[120px] rounded-lg border border-solid border-[#69468f] bg-white px-5 py-2.5 text-sm font-medium text-[#402060] transition-colors hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[46px] min-w-[120px] rounded-lg bg-[#402060] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#35134f] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]"
          >
            {submitting ? 'Submitting…' : 'Submit Extension Request'}
          </button>
        </div>
      </form>
    </section>
  );
};

export default ExtensionRequestPage;
