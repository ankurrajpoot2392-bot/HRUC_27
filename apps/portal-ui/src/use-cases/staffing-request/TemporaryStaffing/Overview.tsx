import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { staffingRequestApi } from '../api/staffingRequestApi';
import { useAuth } from '../../../shared/auth/useAuth';
import type { DashboardStats, RequisitionRow } from '../../../shared/types';
import RequisitionTable from '../components/tables/RequisitionTable';
import { formatDate, formatDateShort } from '../../../shared/utils/format';
import { getStaffingAccess } from '../staffingAccess';
 
const KpiTile: React.FC<{ label: string; value: string | number; sub: string }> = ({ label, value, sub }) => (
  <div className="rounded-xl border border-solid border-[#e8eaf0] bg-white p-5 shadow-sm">
    <div className="text-xs font-medium uppercase tracking-wide text-[#7b8cad]">{label}</div>
    <div className="mt-2 text-2xl font-bold text-[#1a1a2e]">{value}</div>
    <div className="mt-1 text-xs text-[#9ca3af]">{sub}</div>
  </div>
);
 
const Overview: React.FC = () => {
  const { user } = useAuth();
  const { canViewAllRequests, canExportRequests, canCreateRequests, canTrackReadStatus } = getStaffingAccess(user);
  const scopeKey = JSON.stringify([user?.id, user?.role]);
 
  const [stats, setStats]               = useState<DashboardStats | null>(null);
  const [recent, setRecent]             = useState<RequisitionRow[]>([]);
  const [requisitions, setRequisitions] = useState<RequisitionRow[]>([]);
  const [reqTotalCount, setReqTotalCount] = useState(0);
  const [loading, setLoading]           = useState(true);
  const [loadedFor, setLoadedFor]       = useState<string | null>(null);
  const [error, setError]               = useState('');
 
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setStats(null);
    setRecent([]);
    setRequisitions([]);
    setReqTotalCount(0);
 
    const fetch = canViewAllRequests
      ? Promise.all([staffingRequestApi.getDashboard(), staffingRequestApi.getAll({ page: 1, pageSize: 5 })])
          .then(([s, result]) => {
            if (cancelled) return;
            setStats(s);
            setRecent(result.items);
          })
      : staffingRequestApi.getMyRequisitions({ page: 1, pageSize: 10 }).then(result => {
          if (cancelled) return;
          setRequisitions(result.items);
          setReqTotalCount(result.totalCount);
        });
 
    fetch
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load the overview.'); })
      .finally(() => { if (!cancelled) { setLoading(false); setLoadedFor(scopeKey); } });
 
    return () => { cancelled = true; };
  }, [scopeKey, canViewAllRequests]);
 
  if (loading || loadedFor !== scopeKey) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[#888]">Loading overview…</div>
    );
  }
 
  if (error) {
    return (
      <div className="rounded-xl border border-solid border-[#fca5a5] bg-[#fef2f2] px-5 py-4 text-sm text-[#b91c1c]" role="alert">
        {error}
      </div>
    );
  }
 
  // KPIs for Requester view
  const reqUrgent = requisitions.filter(r => r.isUrgent).length;
  const reqLatest = [...requisitions].sort((a, b) =>
    (b.submittedUtc ?? '').localeCompare(a.submittedUtc ?? ''))[0] ?? null;
 
  return (
    <section aria-labelledby="overview-heading">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          {/* <span className="inline-block rounded-full bg-[#ede6f6] px-3 py-1 text-xs font-medium text-[#402060]">
            Temporary &amp; Agency Staffing · Phase 1
          </span> */}
          <h1 id="overview-heading" className="mt-2 mb-1 text-[22px] font-semibold leading-tight text-[#1a1a2e]">
            {canViewAllRequests ? 'Temporary staffing request register' : 'My temporary staffing requests'}
          </h1>
          <p className="m-0 text-sm text-[#6b7280]">
            {canViewAllRequests
              ? 'View every submitted request and export the register for Finance reporting.'
              : 'Submit a new request and see the requests you have already raised.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* {canExportRequests && (
            <>
              <button
                type="button"
                onClick={() => { void staffingRequestApi.exportCsv(); }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-solid border-[#402060] bg-white px-4 py-2 text-sm font-medium text-[#402060] hover:bg-[#f3edf8]"
              >Export CSV</button>
              <button
                type="button"
                onClick={() => { void staffingRequestApi.exportExcel(); }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#402060] px-4 py-2 text-sm font-medium text-white hover:bg-[#35134f]"
              >Export Excel</button>
            </>
          )} */}
          {canCreateRequests && (
            <Link
              to="/temporary-staffing/new"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#402060] px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-[#35134f]"
            >
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3v18M3 12h18"/></svg>
              New Staffing Request
            </Link>
          )}
        </div>
      </div>
 
      {/* ── Phase 1 scope banner ── */}
      {/* <div className="mt-5 flex items-center gap-3 rounded-xl border border-solid border-[#ddd6fe] bg-[#f5f3ff] px-4 py-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#402060] text-xs font-bold text-white">1</span>
        <div className="min-w-0 text-sm">
          <strong className="font-semibold text-[#402060]">Phase 1 ends at request submission and reporting</strong>
          <span className="mt-0.5 block text-[#6b7280]">No approval, clarification, EC/CFO routing, approval code, XMS or Reed workflow is included in this delivery phase.</span>
        </div>
      </div> */}
 
      {/* ── KPI tiles ── */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {canViewAllRequests ? (
          <>
            <KpiTile label="Total requests" value={stats?.totalRequests ?? 0} sub="Across the register" />
            <KpiTile label="Departments" value={stats?.departmentsRepresented ?? 0} sub="Represented" />
            <KpiTile
              label="Latest submission"
              value={stats?.latestRequestNumber || '—'}
              sub={stats?.latestSubmittedAt ? formatDate(stats.latestSubmittedAt) : 'No requests yet'}
            />
          </>
        ) : (
          <>
            <KpiTile label="My requests" value={reqTotalCount} sub="Submitted by you" />
            {/* <KpiTile label="Urgent requests" value={reqUrgent} sub={reqUrgent > 0 ? 'Flagged as urgent' : 'None flagged'} /> */}
            <KpiTile
              label="Latest request"
              value={reqLatest ? (reqLatest.requestNumber ?? `TSR-${String(reqLatest.staffingRequestId).padStart(5, '0')}`) : '—'}
              sub={reqLatest?.submittedUtc ? formatDateShort(reqLatest.submittedUtc) : 'No requests yet'}
            />
            <KpiTile label="Status" value={reqLatest?.statusName || '—'} sub="Most recent request" />
          </>
        )}
      </div>
 
      {/* ── Phase info cards ── */}
      {/* <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-solid border-[#e8eaf0] bg-white p-5 shadow-sm">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#7b8cad]">Included</div>
          {[
            ['Controlled temporary staffing form', 'Capture the agreed staffing information consistently.'],
            ['Requester history', 'Department users can see the requests they submitted.'],
            ['Central request register', 'Finance Approvers and Administrators can see every request and export it.'],
          ].map(([title, desc]) => (
            <div key={title} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0 border-b border-[#f5f5f5] last:border-0">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#d1fae5] text-[#059669]">
                <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m5 12 5 5L20 7"/></svg>
              </span>
              <div>
                <div className="text-sm font-medium text-[#253354]">{title}</div>
                <div className="text-xs text-[#6b7280]">{desc}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-solid border-[#e8eaf0] bg-white p-5 shadow-sm">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#7b8cad]">Not included</div>
          {['Clarification workflow', 'Finance / EC / CFO approvals', 'Automated notifications &amp; reminders', 'XMS / Reed integration'].map(item => (
            <div key={item} className="flex items-center justify-between border-b border-[#f5f5f5] py-2.5 first:pt-0 last:border-0 last:pb-0">
              <span className="text-sm text-[#6b7280]" dangerouslySetInnerHTML={{ __html: item }} />
              <span className="ml-3 shrink-0 rounded-full bg-[#f3f4f6] px-2 py-0.5 text-[10px] font-medium text-[#9ca3af]">Later</span>
            </div>
          ))}
        </div>
      </div> */}
 
      {/* ── Recent requests table ── */}
      <div className="mt-5 overflow-hidden rounded-xl border border-solid border-[#e8eaf0] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#f5f5f5] px-5 py-4">
          <div>
            <div className="text-sm font-semibold text-[#253354]">
              {canViewAllRequests ? 'Recent submitted requests' : 'Your recent requests'}
            </div>
            <div className="mt-0.5 text-xs text-[#9ca3af]">Showing the most recent requests.</div>
          </div>
          <Link
            to="/temporary-staffing/requests"
            className="rounded-lg border border-solid border-[#d1d5db] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] no-underline hover:bg-[#f9fafb]"
          >
            View all
          </Link>
        </div>
        <RequisitionTable
          rows={canViewAllRequests ? recent : requisitions}
          limit={canViewAllRequests ? undefined : 5}
          showRequesterName={canViewAllRequests}
          canTrackReadStatus={canTrackReadStatus}
        />
      </div>
    </section>
  );
};
 
export default Overview;
 
 