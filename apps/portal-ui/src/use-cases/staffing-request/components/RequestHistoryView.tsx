import React, { useState } from 'react';
import { formatDate, formatDateShort } from '../../../shared/utils/format';
import { staffingRequestApi } from '../api/staffingRequestApi';

export interface RequestHistoryEvent {
  id: string;
  status: string;
  actor: string;
  date: string;
  commentTitle?: string;
  comment?: string;
  hasAttachment?: boolean;
  approvedFrom?: string | null;
  approvedTo?: string | null;
}

interface Props {
  history: RequestHistoryEvent[];
  currentStatus: string;
  requestId: number;
}

const panelClass = 'request-panel min-w-0 rounded-lg border border-solid border-[#e8eaf0] bg-white p-4';

// These colours describe the supplied status; they do not control the workflow.
function eventAppearance(status: string) {
  switch (status.toLowerCase()) {
    case 'rejected':
      return { card: 'border-transparent border-l-[3px] border-l-red-600 bg-red-50', badge: 'bg-[#dc2626] text-white', dot: 'bg-[#dc2626]' };
    case 'returned':
      return { card: 'border-transparent border-l-[3px] border-l-amber-500 bg-[#fef3c7]', badge: 'bg-amber-100 text-[#92400e]', dot: 'bg-[#d97706]' };
    case 'approved':
    case 'approved by finance reviewer':
      return { card: 'border-[#e8eaf0] bg-green-50', badge: 'bg-green-100 text-[#059669]', dot: 'bg-[#059669]' };
    case 'awaiting business justification':
      return { card: 'border-[#e8eaf0] bg-[#f5f3ff]', badge: 'bg-[#f3edf8] text-[#402060]', dot: 'bg-[#402060]' };
    default:
      return { card: 'border-[#e8eaf0] bg-white', badge: 'bg-blue-100 text-blue-700', dot: 'bg-[#4f46e5]' };
  }
}

const RequestHistoryView: React.FC<Props> = ({ history, currentStatus, requestId }) => {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState('');
  const events = [...history].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  async function downloadAttachment(historyId: string) {
    setDownloadError('');
    setDownloadingId(historyId);
    try {
      await staffingRequestApi.downloadHistoryAttachment(requestId, historyId);
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : 'Unable to download the document.');
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div className="request-history">
      <section className={panelClass} aria-labelledby="activity-timeline-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="activity-timeline-heading" className="m-0 text-lg font-medium">Activity timeline</h2>
          <span className="text-xs tracking-wide text-[#6b7280]">Newest first</span>
        </div>
        {downloadError && <p role="alert" className="mb-4 text-sm text-red-700">{downloadError}</p>}
        {events.length ? (
          <ol className="m-0 list-none p-0">
            {events.map((event, index) => {
              const appearance = eventAppearance(event.status);
              const isCurrent = index === 0 && event.status.toLowerCase() === currentStatus.toLowerCase();
              return (
                <li key={event.id} className="relative pb-2 pl-8 last:pb-0">
                  {index < events.length - 1 && <span aria-hidden="true" className="absolute top-7 -bottom-7 left-2 w-px bg-[#d8ddec]" />}
                  <span aria-hidden="true" className="absolute top-5 left-0.5 flex size-4 items-center justify-center rounded-full border border-solid border-[#d8ddec] bg-white">
                    <span data-status={event.status.toLowerCase()} className={`request-history-dot size-1.5 rounded-full ${appearance.dot}`} />
                  </span>
                  <article data-status={event.status.toLowerCase()} className={`request-history-event min-w-0 rounded-lg border border-solid p-3 ${appearance.card}`}>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span data-status={event.status.toLowerCase()} className={`request-status-badge rounded-full px-2.5 py-1 text-xs font-medium ${appearance.badge}`}>{event.status}</span>
                      {isCurrent && <span className="text-xs text-[#6b7280]">Current state</span>}
                    </div>
                    <p className="m-0 text-sm break-words">{event.actor}</p>
                    <time dateTime={event.date} className="mt-1 block text-xs text-[#6b7280]">{formatDate(event.date)}</time>
                    {(event.approvedFrom || event.approvedTo) && (
                      <p className="mt-2 mb-0 text-sm text-[#374151]">
                        {event.approvedFrom && <span>From: <strong>{formatDateShort(event.approvedFrom)}</strong></span>}
                        {event.approvedFrom && event.approvedTo && <span className="mx-1">→</span>}
                        {event.approvedTo && <span>To: <strong>{formatDateShort(event.approvedTo)}</strong></span>}
                      </p>
                    )}
                    {event.commentTitle && <p className="mt-2 mb-0 text-sm font-semibold break-words">{event.commentTitle}</p>}
                    {event.comment && <p className="mt-2 mb-0 text-sm leading-relaxed break-words whitespace-pre-wrap">{event.comment}</p>}
                    {event.hasAttachment && (
                      <button
                        type="button"
                        disabled={downloadingId !== null}
                        onClick={() => void downloadAttachment(event.id)}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-solid border-[#d1d5db] bg-white px-3 py-1.5 text-xs font-medium text-[#402060] hover:bg-[#f3edf8] disabled:opacity-60"
                      >
                        <svg className="size-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                        {downloadingId === event.id ? 'Downloading document…' : 'Business Justification Document'}
                      </button>
                    )}
                  </article>
                </li>
              );
            })}
          </ol>
        ) : <p className="my-5 text-sm text-[#6b7280]">No request history available.</p>}
        <p className="mt-4 mb-0 text-xs text-[#6b7280]">{events.length} events · All request activity shown</p>
      </section>

    </div>
  );
};

export default RequestHistoryView;
