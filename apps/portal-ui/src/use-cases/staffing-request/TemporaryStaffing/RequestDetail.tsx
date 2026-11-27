import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { ResubmitPrefill } from '../../../shared/types';
import { staffingRequestApi } from '../api/staffingRequestApi';
import type { StaffingRequestDetail, FinanceDecisionHistoryItem } from '../../../shared/types';
import { useAuth } from '../../../shared/auth/useAuth';
import { ApiClientError } from '../../../api/api-client';
import RequestDetailView from '../components/RequestDetailView';
import type { RequestHistoryEvent } from '../components/RequestDetailView';

function decisionCodeToStatus(code: string): string {
  switch (code.toUpperCase()) {
    case 'APPROVE':       return 'Approved by Finance Reviewer';
    case 'RETURN':        return 'Returned';
    case 'REJECT':        return 'Rejected';
    case 'OUT_OF_BUDGET': return 'Awaiting Business Justification';
    default:              return code;
  }
}

function toHistoryEvent(item: FinanceDecisionHistoryItem): RequestHistoryEvent {
  const status = decisionCodeToStatus(item.decisionCode);
  return {
    id:             String(item.staffingRequestStatusHistoryId),
    status,
    actor:          item.reviewerName ?? 'Finance Reviewer',
    date:           item.decisionUtc ?? '',
    commentTitle:   item.decisionReason ? (status === 'Returned' ? 'Return Reason' : status === 'Rejected' ? 'Rejection Reason' : undefined) : undefined,
    comment:        item.decisionReason ?? undefined,
    hasAttachment:  item.hasAttachment,
    approvedFrom:   item.approvedExtensionFromDate ?? item.approvedFromDate ?? undefined,
    approvedTo:     item.approvedExtensionToDate   ?? item.approvedToDate   ?? undefined,
  };
}

const RequestDetail: React.FC = () => {
  const { user, isFinanceApprover, isAdmin, isRequester } = useAuth();
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [request,  setRequest]  = useState<StaffingRequestDetail | null>(null);
  const [history,  setHistory]  = useState<RequestHistoryEvent[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const scopeKey = id ?? '';

  const loadData = useCallback(async (requestId: number, cancelled: { value: boolean }) => {
    setLoadError('');
    setHistoryError('');
    setNotFound(false);
    try {
      const [detail, approvalHistory] = await Promise.all([
        staffingRequestApi.getById(requestId),
        staffingRequestApi.getApprovalHistory(requestId).catch((error: unknown) => {
          if (!cancelled.value) setHistoryError(error instanceof Error ? error.message : 'Request history could not be loaded.');
          return [] as FinanceDecisionHistoryItem[];
        }),
      ]);
      if (!cancelled.value) {
        setRequest(detail);
        setHistory(approvalHistory.map(toHistoryEvent));
      }
    } catch (error) {
      if (!cancelled.value) {
        if (error instanceof ApiClientError && error.status === 404) setNotFound(true);
        else setLoadError(error instanceof Error ? error.message : 'The request could not be loaded.');
      }
    } finally {
      if (!cancelled.value) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const cancelled = { value: false };
    setLoading(true);
    setRequest(null);
    setHistory([]);
    setNotFound(false);
    void loadData(Number(id), cancelled);
    return () => { cancelled.value = true; };
  }, [scopeKey, loadData]);

  const handleDecisionRecorded = useCallback(() => {
    const cancelled = { value: false };
    setLoading(true);
    void loadData(Number(id), cancelled);
  }, [id, loadData]);

  const handleResubmit = useCallback(() => {
    if (!request) return;
    const prefill: ResubmitPrefill = {
      staffingRequestId: request.staffingRequestId,
      originalStatus:    request.statusName,
      departmentName:    request.departmentName,
      staffCategoryName: request.staffCategoryName,
      reasonName:        request.reasonName,
      positionName:      request.positionName,
      costCentre:        request.costCode,
      locationCode:      request.locationCode,
      establishmentNumber: request.establishmentNumber,
      jobTitle:          request.jobTitle,
      candidateName:     request.candidateName,
      weeklyHours:       request.weeklyHours,
      agencyName:        request.agencyName,
      startDate:         request.startDate,
      endDate:           request.endDate,
      authorisedBy:      request.authorisedBy ?? request.managerName,
      comments:          request.comments,
      isUrgent:          request.isUrgent,
      jobCount:     request.jobCount,
    };
    navigate('/temporary-staffing/new', { state: { prefill } });
  }, [request, navigate]);

  if (loading) {
    return <div className="flex items-center justify-center py-20 text-sm text-[#888]">Loading request…</div>;
  }

  if (notFound || !request) {
    return (
      <div role={loadError ? 'alert' : undefined} className="flex flex-col items-center justify-center gap-4 rounded-xl border border-solid border-[#e8eaf0] bg-white py-20 text-center shadow-sm">
        <svg className="size-10 text-[#d1d5db]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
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

  return (
    <>
    {loadError && <p role="alert" className="mb-4 text-sm text-red-700">{loadError}</p>}
    {historyError && <p role="alert" className="mb-4 text-sm text-red-700">{historyError}</p>}
    <RequestDetailView
      request={request}
      history={history}
      isFinanceApprover={(isFinanceApprover || isAdmin) && user?.dbUserId !== request.requesterPrincipalId}
      isRequester={isRequester && user?.dbUserId === request.requesterPrincipalId}
      onDecisionRecorded={handleDecisionRecorded}
      onResubmit={isRequester && user?.dbUserId === request.requesterPrincipalId ? handleResubmit : undefined}
    />
    </>
  );
};

export default RequestDetail;
