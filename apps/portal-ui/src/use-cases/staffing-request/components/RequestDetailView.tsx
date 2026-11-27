import React, { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { StaffingRequestDetail } from '../../../shared/types';
import { formatDate, formatDateShort } from '../../../shared/utils/format';
import RequestHistoryView, { type RequestHistoryEvent } from './RequestHistoryView';
import RequestActionPanel from './RequestActionPanel';

export type { RequestHistoryEvent } from './RequestHistoryView';

interface Props {
  request: StaffingRequestDetail;
  history?: RequestHistoryEvent[];
  isFinanceApprover?: boolean;
  isRequester?: boolean;
  onDecisionRecorded?: () => void;
  onResubmit?: () => void;
}

const panelClass = 'request-panel rounded-lg border border-solid border-[#e8eaf0] bg-white p-4 sm:p-5';
const DocumentIcon = () => <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2h8l4 4v16H6zM14 2v5h4M9 12h6M9 16h6"/></svg>;
const HistoryIcon = () => <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3h18v14H8l-5 4z"/><path d="m12 6 1.2 2.5 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4z"/></svg>;

function statusClass(status: string) {
  switch (status.toLowerCase()) {
    case 'rejected': return 'bg-[#dc2626] text-white';
    case 'approved': return 'bg-[#059669] text-white';
    case 'returned': case 'pending': return 'bg-[#d97706] text-white';
    case 'draft': return 'bg-[#e5e7eb] text-[#555]';
    default: return 'bg-[#5ca4ff] text-white';
  }
}
const StatusBadge: React.FC<{ status: string }> = ({ status }) => <span data-status={status.toLowerCase()} className={`request-status-badge inline-block rounded-full px-3 py-1 text-xs font-medium ${statusClass(status)}`}>{status}</span>;
const Field: React.FC<{ label: string; value?: React.ReactNode; className?: string }> = ({ label, value, className = '' }) => (
  <div className={`min-w-0 ${className}`}>
    <dt className="mb-2 text-xs font-normal text-[#6b7280] sm:text-sm">{label}</dt>
    <dd className="m-0 text-sm font-medium break-words text-[#1a1a2e] sm:text-base">{value === '' || value == null ? '—' : value}</dd>
  </div>
);

const statusIsSubmitted          = (s: string) => s.toLowerCase() === 'submitted';
const statusIsApproved           = (s: string) => s.toLowerCase().includes('approved');
const statusIsExactlyApproved    = (s: string) => s.toLowerCase() === 'approved';
const statusIsExtensionSubmitted = (s: string) => s.toLowerCase() === 'extension submitted';
const statusIsReturned           = (s: string) => s.toLowerCase() === 'returned';
const statusIsRejected           = (s: string) => s.toLowerCase() === 'rejected';
const statusIsOutOfBudget        = (s: string) => s.toLowerCase() === 'awaiting business justification';

// Presentation only: the existing page supplies the request. History is an optional UI prop.
const RequestDetailView: React.FC<Props> = ({ request, history = [], isFinanceApprover = false, isRequester = false, onDecisionRecorded, onResubmit }) => {
  const [tab, setTab] = useState<'details' | 'history'>('details');
  const navigate = useNavigate();

  const pageTitle = tab === 'history' ? 'Request history' : 'Request details';
  const tabId = useId();
  const number = request.legacyRequestId ?? `TSR-${String(request.staffingRequestId).padStart(5, '0')}`;
  const submitted = request.submittedUtc;

  return (
    <section aria-labelledby="request-detail-heading" className="request-detail-view text-[#1a1a2e]">
      <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6b7280] sm:text-sm"><Link to="/temporary-staffing/requests" className="text-inherit no-underline hover:underline">My Staffing Request</Link><span aria-hidden="true">/</span><span>{number}</span><span aria-hidden="true">/</span><span aria-current="page" className="text-[#402060]">{pageTitle}</span></nav>
      <h1 id="request-detail-heading" className="mt-0 mb-5 flex items-center gap-3 text-2xl font-semibold sm:text-[28px]"><DocumentIcon />{pageTitle}</h1>
      <section aria-label="Request summary" className="request-summary rounded-xl border border-solid border-[#e8eaf0] bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <p className="mt-0 mb-2 text-xs font-medium tracking-wide text-[#402060]">TEMPORARY STAFFING REQUEST</p>
            <h2 className="m-0 text-xl leading-snug font-semibold break-words sm:text-2xl">{request.staffCategoryName ?? request.positionName} — {request.departmentName}</h2>
          </div>
          <div className="shrink-0 sm:text-right">
            <div className="mb-2 text-xs text-[#6b7280]">Status</div>
            <div className="flex flex-wrap gap-2 sm:justify-end">
              {request.isUrgent && <span data-status="pending" className="request-status-badge rounded-full bg-[#fef3c7] px-3 py-1 text-xs font-medium text-[#92400e]">Urgent</span>}
              <StatusBadge status={request.statusName} />
            </div>
          </div>
        </div>
        <dl className="mt-5 mb-0 grid grid-cols-1 gap-x-6 gap-y-5 border-0 border-t border-solid border-[#e8eaf0] pt-5 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Request ID" value={<span className="font-semibold text-[#402060]">{number}</span>} />
          <Field label="Requester" value={request.requesterName} />
          <Field label="Department" value={request.departmentName} />
          <Field label="Submitted" value={submitted ? formatDate(submitted) : null} />
        </dl>
      </section>
      <div role="tablist" aria-label="Request sections" className="mt-5 mb-4 flex gap-6 border-0 border-b border-solid border-[#e8eaf0]">
        {(['details', 'history'] as const).map(name => <button key={name} id={`${tabId}-${name}-tab`} type="button" role="tab" aria-selected={tab === name} aria-controls={`${tabId}-${name}-panel`} tabIndex={tab === name ? 0 : -1} onClick={() => setTab(name)} onKeyDown={event => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) { event.preventDefault(); const next = event.key === 'Home' ? 'details' : event.key === 'End' ? 'history' : name === 'details' ? 'history' : 'details'; setTab(next); document.getElementById(`${tabId}-${next}-tab`)?.focus(); } }} className={`request-tab flex min-h-11 items-center gap-2 border-0 border-b-2 border-solid bg-transparent px-1 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-brand-purple ${tab === name ? 'border-[#69468f] text-[#402060]' : 'border-transparent text-[#6b7280]'}`}>{name === 'details' ? <DocumentIcon/> : <HistoryIcon/>}<span className="capitalize">{name}</span>{name === 'history' && <span className="rounded bg-[#f3edf8] px-2 py-0.5 text-xs text-[#402060]">{history.length}</span>}</button>)}
      </div>
      {tab === 'details' ? <div id={`${tabId}-details-panel`} role="tabpanel" aria-labelledby={`${tabId}-details-tab`} className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
          <section className={panelClass}><h2 className="mt-0 mb-4 flex items-center gap-3 border-0 border-b border-solid border-[#e8eaf0] pb-4 text-lg font-semibold"><DocumentIcon/>Request information</h2>
            <dl className="m-0 grid grid-cols-1 gap-4 sm:grid-cols-2"><Field label="Requester" value={request.requesterName}/><Field label="Department" value={request.departmentName}/><Field label="Staffing Requirement / Type" value={request.staffCategoryName}/><Field label="Position" value={request.jobGroup ? `${request.positionName} - ${request.jobGroup}` : request.positionName}/><Field className="sm:col-span-2" label="Reason for temporary staffing" value={request.reasonName}/></dl>
            <dl className="mt-4 mb-0 grid grid-cols-1 gap-4 border-0 border-t border-solid border-[#e8eaf0] pt-4 sm:grid-cols-2">
              <Field label="Cost code" value={request.locationCode ? `${request.costCode}-${request.locationCode}` : request.costCode}/>
              <Field
                label="Establishment no."
                value={
                  request.establishmentNumber
                    ? <span className="inline-flex flex-wrap items-center gap-2">
{request.establishmentNumberPrefix && (
  <span
    title={request.establishmentNumberPrefixDescription ?? ""}
    className="inline-flex items-center gap-1 rounded-full border border-solid border-[#a78bfa] bg-[#ede9fe] px-2.5 py-0.5 text-xs font-semibold text-[#6d28d9]"
  >
    <svg className="size-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14"/></svg>
    {request.establishmentNumberPrefix}
  </span>
)}
                        <span>{request.establishmentNumber}</span>
                        
                      </span>
                    : null
                }
              />
              {request.estimatedCost != null && <Field label="Estimated cost" value={new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(request.estimatedCost)}/>}
            </dl>
          </section>
          <section className={panelClass}><h2 className="mt-0 mb-4 flex items-center gap-3 border-0 border-b border-solid border-[#e8eaf0] pb-4 text-lg font-semibold"><svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="6" r="3"/><path d="M4 21v-2a8 8 0 0 1 16 0v2z"/></svg>Agency details</h2><dl className="m-0 grid grid-cols-1 gap-4 sm:grid-cols-2"><Field label="Agency" value={request.agencyName}/><Field label="Existing Candidate name" value={request.candidateName}/><Field label="Job title" value={request.jobTitle}/>{request.weeklyHours != null && <Field label="Required hours / week" value={`${request.weeklyHours} hrs`}/>} <Field label="Staff Quantity" value={`${request.jobCount}`}/> {request.startDate && <Field label="Agency required from" value={formatDateShort(request.startDate)}/>} {request.endDate && <Field label="Agency required to" value={formatDateShort(request.endDate)}/>} {(request.authorisedBy || request.managerName) && <Field label="Authorised by" value={request.authorisedBy || request.managerName}/>}</dl></section>
          {isFinanceApprover && (
            <section className={`${panelClass} xl:col-span-2`}>
              <h2 className="mt-0 mb-4 flex items-center gap-3 border-0 border-b border-solid border-[#e8eaf0] pb-4 text-lg font-semibold">

                Rate Ranges
              </h2>
              <dl className="m-0 grid grid-cols-1 gap-4 sm:grid-cols-2">
               
                  <Field
                    label="Agency Rate Range"
                    value={request.externalRateUnit ? `${request.externalRate} ${request.externalRateUnit}` : request.externalRate}
                  />
                
                
                  <Field
                    label="Internal Rate Range"
                    value={request.internalRateUnit ? `${request.internalRate} ${request.internalRateUnit}` : request.internalRate}
                  />
               
              </dl>
            </section>
          )}

          {request.comments && <section className={`${panelClass} xl:col-span-2`}><h2 className="mt-0 mb-3 text-lg font-semibold">Comments</h2><p className="m-0 text-sm leading-relaxed whitespace-pre-wrap">{request.comments}</p></section>}

          {/* Finance decision outcome — visible to Requester and Finance Reviewer */}
          {statusIsApproved(request.statusName) && (request.historyApprovedFrom || request.historyApprovedTo || request.hrucCode || request.hrucCodes || request.approvedFromDate || request.approvedToDate || request.extensionFromDate || request.extensionToDate) && (
            <section className={`${panelClass} xl:col-span-2 border-[#bbf7d0] bg-[#f0fdf4]`}>
              <h2 className="mt-0 mb-4 flex items-center gap-3 border-0 border-b border-solid border-[#bbf7d0] pb-4 text-lg font-semibold text-[#166534]">
                <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>
                Finance Approval
              </h2>
              <dl className="m-0 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Approved from" value={(request.historyApprovedFrom ?? request.approvedFromDate) ? formatDateShort((request.historyApprovedFrom ?? request.approvedFromDate)!) : null} />
                <Field label="Approved to"   value={(request.historyApprovedTo   ?? request.approvedToDate)   ? formatDateShort((request.historyApprovedTo   ?? request.approvedToDate)!)   : null} />
                {(request.hrucCodes || request.hrucCode) && <Field label="HRUC Code(s)" value={request.hrucCodes ?? request.hrucCode} />}
                {request.financeReviewerName && <Field label="Reviewed by" value={request.financeReviewerName} />}
                {request.extensionFromDate && <Field label="Extension approved from" value={formatDateShort(request.extensionFromDate)} />}
                {request.extensionToDate   && <Field label="Extension approved to"   value={formatDateShort(request.extensionToDate)}   />}
              </dl>
            </section>
          )}

          {(statusIsReturned(request.statusName) || statusIsRejected(request.statusName)) && (request.historyComments || request.decisionReason) && (
            <section className={`${panelClass} xl:col-span-2 ${statusIsRejected(request.statusName) ? 'border-[#fca5a5] bg-[#fef2f2]' : 'border-[#fcd34d] bg-[#fffbeb]'}`}>
              <h2 className={`mt-0 mb-3 text-lg font-semibold ${statusIsRejected(request.statusName) ? 'text-[#b91c1c]' : 'text-[#92400e]'}`}>
                {statusIsRejected(request.statusName) ? 'Rejection Reason' : 'Return Reason'}
              </h2>
              <p className="m-0 text-sm leading-relaxed whitespace-pre-wrap">{request.historyComments ?? request.decisionReason}</p>
              {request.financeReviewerName && <p className="mt-2 mb-0 text-xs text-[#6b7280]">Reviewed by {request.financeReviewerName}{request.financeDecisionUtc ? ` · ${formatDate(request.financeDecisionUtc)}` : ''}</p>}
            </section>
          )}

          {/* Finance action panel — for Finance Reviewers on Submitted or Extension Submitted requests */}
          {isFinanceApprover && (statusIsSubmitted(request.statusName) || statusIsExtensionSubmitted(request.statusName)) && onDecisionRecorded && (
            <div className="min-w-0 xl:col-span-2">
              <RequestActionPanel
                requestId={request.staffingRequestId}
                onDecisionRecorded={onDecisionRecorded}
                isExtensionDecision={statusIsExtensionSubmitted(request.statusName)}
                requesterStartDate={statusIsExtensionSubmitted(request.statusName) ? request.extensionFromDate : request.startDate}
                requesterEndDate={statusIsExtensionSubmitted(request.statusName) ? request.extensionToDate : request.endDate}
              />
            </div>
          )}

          {/* Extension request panel — only for the requester when request is exactly Approved */}
          {isRequester && statusIsExactlyApproved(request.statusName) && (
            <div className="min-w-0 xl:col-span-2">
              <section className="request-panel rounded-xl border border-solid border-[#bbf7d0] bg-[#f0fdf4] p-4 sm:p-5">
                <h2 className="mt-0 mb-2 flex items-center gap-3 text-lg font-semibold text-[#166534]">
                  <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2z"/></svg>
                  Request Extension
                </h2>
                <p className="mt-0 mb-4 text-sm text-[#166534]">
                  Submit an extension request to extend the approved date range for this staffing request.
                </p>
                <button
                  type="button"
                  onClick={() => navigate(`/temporary-staffing/requests/${request.staffingRequestId}/extend`)}
                  className="min-h-11 rounded-lg border-0 bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
                >
                  Submit Extension Request
                </button>
              </section>
            </div>
          )}

          {/* Resubmit panel — only for the requester when Returned or Awaiting Business Justification */}
          {onResubmit && (statusIsReturned(request.statusName) || statusIsOutOfBudget(request.statusName)) && (
            <div className="min-w-0 xl:col-span-2">
              <section className="request-panel rounded-xl border border-solid border-[#ddd6fe] bg-[#f5f3ff] p-4 sm:p-5">
                <h2 className="mt-0 mb-2 flex items-center gap-3 text-lg font-semibold text-[#3730a3]">
                  <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 .49-4.5"/></svg>
                  Resubmit this request
                </h2>
                <p className="mt-0 mb-4 text-sm text-[#4c1d95]">
                  {statusIsReturned(request.statusName)
                    ? 'Your request was returned for amendment. Please address the feedback provided, then resubmit with updated details.'
                    : 'Your request requires a business justification. Once ready, resubmit with the updated details.'}
                </p>
                <button
                  type="button"
                  onClick={onResubmit}
                  className="min-h-11 rounded-lg border-0 bg-[#402060] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#35134f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#69468f]"
                >
                  Resubmit Request
                </button>
              </section>
            </div>
          )}
      </div> : <div id={`${tabId}-history-panel`} role="tabpanel" aria-labelledby={`${tabId}-history-tab`}><RequestHistoryView history={history} currentStatus={request.statusName} requestId={request.staffingRequestId}/></div>}
    </section>
  );
};

export default RequestDetailView;
