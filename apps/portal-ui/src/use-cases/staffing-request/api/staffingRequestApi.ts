import type {
  StaffingRequestDetail,
  DashboardStats,
  RequisitionRow,
  CreateRequisitionPayload,
  FinanceDecisionPayload,
  FinanceDecisionHistoryItem,
  RequisitionListParams,
  PagedResult,
  StaffCategoryOption,
  LookupData,
} from '../../../shared/types';
import { apiClient } from '../../../api/api-client';
import { toast } from '../../../shared/components/Toast';
import { getAuthSession } from '../../../shared/auth/authSession';
import { getStaffingAccess } from '../staffingAccess';
 
// ── Response envelope ────────────────────────────────────────────────────────
 
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
}
 
async function unwrap<T>(promise: Promise<ApiResponse<T>>): Promise<T> {
  const res = await promise;
  if (!res.success || res.data === undefined) {
    throw new Error(res.message ?? 'API request failed');
  }
  return res.data;
}
 
// ── Helpers ──────────────────────────────────────────────────────────────────
 
function requireExportAccess(): void {
  if (!getStaffingAccess(getAuthSession()?.user ?? null).canExportRequests) {
    throw new Error('Only Finance Approvers and Administrators can export the request register.');
  }
}
 
/** Normalises a response that is either a paged result or a legacy flat array. */
function toPagedResult<T>(raw: PagedResult<T> | T[]): PagedResult<T> {
  if (Array.isArray(raw)) return { items: raw, totalCount: raw.length };
  return raw;
}
 
function buildQuery(params?: RequisitionListParams): string {
 const qs = new URLSearchParams();
  if (params?.page)             qs.set('page',            String(params.page));
  if (params?.pageSize != null) qs.set('pageSize',        String(params.pageSize));
  if (params?.dateFilter)       qs.set('dateFilter',      params.dateFilter);
  if (params?.staffCategoryId)  qs.set('staffCategoryId', String(params.staffCategoryId));
  if (params?.search?.trim())   qs.set('search',          params.search.trim());
  if (params?.submittedFrom)    qs.set('submittedFrom',   params.submittedFrom);
  if (params?.submittedTo)      qs.set('submittedTo',     params.submittedTo);
  const str = qs.toString();
  return str ? `?${str}` : '';
}
 
// ── Export column definitions ────────────────────────────────────────────────
 
export type ExportCol = {
  key: string;
  label: string;
  financeOnly?: boolean;
  get: (r: RequisitionRow) => string | number | boolean | null;
};

const dateOnly = (v: string | null | undefined): string => (v ? v.split('T')[0] : '');
const dateTime = (v: string | null | undefined): string => (v ? v.slice(0, 16).replace('T', ' ') : '');

export const EXPORT_HEADERS: ExportCol[] = [
  { key: 'requestId',       label: 'Request ID',                                    get: r => r.legacyRequestId ?? `#${r.staffingRequestId}` },
  { key: 'requesterName',   label: 'Requester Name',                                get: r => r.requesterName ?? '' },
  { key: 'requesterEmail',  label: 'Requester Email',                               get: r => r.requesterEmail ?? '' },
  { key: 'submittedDate',   label: 'Submitted Date',                                get: r => dateTime(r.submittedUtc) },
  { key: 'status',          label: 'Status',                                        get: r => r.statusName },
  { key: 'hrucCode',        label: 'HRUC Code',                                     get: r => r.hrucCode ?? '' },
  { key: 'staffQty',        label: 'Staff Quantity',                                get: r => r.jobCount },
  { key: 'approvedFrom',    label: 'Approved From Date',                            get: r => dateOnly(r.historyApprovedFrom) },
  { key: 'approvedTo',      label: 'Approved To Date',                              get: r => dateOnly(r.historyApprovedTo) },
  { key: 'extensionFrom',   label: 'Extension From Date',                           get: r => dateOnly(r.extensionApprovedFrom) },
  { key: 'extensionTo',     label: 'Extension To Date',                             get: r => dateOnly(r.extensionApprovedTo) },
  { key: 'costCentre',      label: 'Cost Centre',                                   get: r => r.locationCode ? `${r.costCode}-${r.locationCode}` : r.costCode },
  { key: 'staffType',       label: 'Staffing Requirement / Type',                   get: r => r.staffCategoryName },
  { key: 'jobCategory',     label: 'Job Category',                                  get: r => r.jobGroup ? `${r.positionName} - ${r.jobGroup}` : r.positionName },
  { key: 'jobTitle',        label: 'Job Title of Required Agency Postholder',       get: r => r.jobTitle ?? '' },
  { key: 'department',      label: 'Department / School',                           get: r => r.departmentName },
  { key: 'reason',          label: 'Reason for Agency Cover',                       get: r => r.reasonName },
  { key: 'otherReason',     label: 'Please specify the other reason',               get: r => r.otherReason ?? '' },
  { key: 'estNumber',       label: 'Establishment Number',                          get: r => r.establishmentNumber },
  { key: 'estPrefix',       label: 'Establishment Number Prefix',                   get: r => r.establishmentNumberPrefix ?? '' },
  { key: 'estPrefixDesc',   label: 'Establishment Number Prefix Description',       get: r => r.establishmentNumberPrefixDescription ?? '' },
  { key: 'candidateName',   label: 'Existing Candidate Name',                       get: r => r.candidateName ?? '' },
  { key: 'agencyName',      label: 'Agency Name',                                   get: r => r.agencyName ?? '' },
  { key: 'hoursPerWeek',    label: 'Hours per Week',                                get: r => r.weeklyHours ?? '' },
  { key: 'agencyFrom',      label: 'Agency Required From Date',                     get: r => dateOnly(r.startDate) },
  { key: 'agencyTo',        label: 'Agency Required To Date',                       get: r => dateOnly(r.endDate) },
  { key: 'authorisedBy',    label: 'Authorised by Head of School / Service',        get: r => r.authorizedBy ?? '' },
  { key: 'comments',        label: 'Comments',                                      get: r => r.comments ?? '' },
  { key: 'agencyRate',      label: 'Agency Rate Range',       financeOnly: true,    get: r => r.externalRate ?? '' },
  { key: 'agencyRateUnit',  label: 'Agency Rate Range Unit',  financeOnly: true,    get: r => r.externalRateUnit ?? '' },
  { key: 'internalRate',    label: 'Internal Rate Range',     financeOnly: true,    get: r => r.internalRate ?? '' },
  { key: 'internalRateUnit',label: 'Internal Rate Unit',      financeOnly: true,    get: r => r.internalRateUnit ?? '' },
  { key: 'returnReason',    label: 'Return Reason',                                 get: r => r.returnReason ?? '' },
  { key: 'rejectionReason', label: 'Rejection Reason',                              get: r => r.rejectionReason ?? '' },
  { key: 'lastStatusDate',  label: 'Last Status Updated Date/Time',                 get: r => dateTime(r.lastStatusChangedUtc) },
  { key: 'financeReviewer', label: 'Finance Reviewer Name',   financeOnly: true,    get: r => r.financeReviewerName ?? '' },
  { key: 'financeDecision', label: 'Last Finance Decision Date/Time', financeOnly: true, get: r => dateTime(r.lastFinanceDecisionUtc) },
];
 
// ── Public API ────────────────────────────────────────────────────────────────
 
export const staffingRequestApi = {
  /** Fetch paged requests visible to admin/finance roles. */
  getAll: (params?: RequisitionListParams): Promise<PagedResult<RequisitionRow>> =>
    unwrap(apiClient.get<ApiResponse<PagedResult<RequisitionRow> | RequisitionRow[]>>(`/staffing-requests${buildQuery(params)}`))
      .then(toPagedResult),
 
  getById: (id: number): Promise<StaffingRequestDetail> =>
    unwrap(apiClient.post<ApiResponse<StaffingRequestDetail>>(`/requisitions/${id}`, {})),
 
  getDashboard: async (): Promise<DashboardStats> => {
    const result = await staffingRequestApi.getAll({ pageSize: 0 });
    const reqs   = result.items;
    const depts  = new Set(reqs.map(r => r.departmentName)).size;
    const latest = reqs.length
      ? [...reqs].sort((a, b) => (b.submittedUtc ?? '').localeCompare(a.submittedUtc ?? ''))[0]
      : null;
    return {
      totalRequests:         result.totalCount,
      estimatedRequestValue: 0,
      departmentsRepresented: depts,
      latestRequestNumber:   latest ? (latest.legacyRequestId ?? `#${latest.staffingRequestId}`) : '',
      latestSubmittedAt:     latest?.submittedUtc ?? null,
    };
  },
 
  /** Fetch paged requests for the signed-in requester. */
  getMyRequisitions: (params?: RequisitionListParams): Promise<PagedResult<RequisitionRow>> =>
    unwrap(apiClient.get<ApiResponse<PagedResult<RequisitionRow> | RequisitionRow[]>>(`/requisitions${buildQuery(params)}`))
      .then(toPagedResult),
 
  createRequisition: (payload: CreateRequisitionPayload): Promise<{ staffingRequestId: number; requestNumber: string }> =>
    unwrap(apiClient.post<ApiResponse<{ staffingRequestId: number; requestNumber: string }>>('/requisitions', payload)),

  resubmitRequisition: (id: number, payload: CreateRequisitionPayload): Promise<{ staffingRequestId: number; requestNumber: string }> =>
    unwrap(apiClient.post<ApiResponse<{ staffingRequestId: number; requestNumber: string }>>(`/requisitions/${id}/resubmit`, payload)),

  uploadAttachment: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    const data = await unwrap(apiClient.post<ApiResponse<{ url: string }>>('/upload/attachment', formData));
    if (!data.url) throw new Error('File upload failed.');
    return data.url;
  },

  recordFinanceDecision: (id: number, payload: FinanceDecisionPayload): Promise<{ approvalId: number }> =>
    unwrap(apiClient.post<ApiResponse<{ approvalId: number }>>(`/requisitions/${id}/finance-decision`, payload)),

  submitExtension: (id: number, payload: import('../../../shared/types').SubmitExtensionPayload): Promise<{ historyId: number }> =>
    unwrap(apiClient.post<ApiResponse<{ historyId: number }>>(`/requisitions/${id}/submit-extension`, payload)),

  getApprovalHistory: (id: number): Promise<FinanceDecisionHistoryItem[]> =>
    unwrap(apiClient.get<ApiResponse<FinanceDecisionHistoryItem[]>>(`/requisitions/${id}/approval-history`)),

  downloadHistoryAttachment: async (id: number, historyId: string): Promise<void> => {
    const { blob, contentDisposition } = await apiClient.getFile(
      `/requisitions/${id}/approval-history/${encodeURIComponent(historyId)}/attachment`
    );
    if (!contentDisposition && blob.type.startsWith('application/json')) {
      throw new Error('The API returned an invalid document download. Please try again.');
    }
    const encodedFileName = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition ?? '')?.[1];
    const fileName = encodedFileName ? decodeURIComponent(encodedFileName) : 'business-justification-document';
    triggerDownload(blob, fileName);
  },
 
  /** Returns staff categories for the Type filter dropdown. */
  getStaffCategories: (): Promise<StaffCategoryOption[]> =>
    unwrap(apiClient.get<ApiResponse<LookupData>>('/lookups')).then(d => d.staffCategories),

  /** Returns Finance-actionable statuses for the Finance Review decision dropdown. */
  getFinanceStatuses: (): Promise<import('../../../shared/types').StatusOption[]> =>
    unwrap(apiClient.get<ApiResponse<LookupData>>('/lookups')).then(d => d.statuses ?? []),
 
  exportCsv: async (params?: RequisitionListParams, selectedFields?: Set<string>): Promise<void> => {
    requireExportAccess();
    const result = await staffingRequestApi.getAll({ ...params, pageSize: 0 });
    exportAsCsv(result.items, selectedFields);
  },

  exportExcel: async (params?: RequisitionListParams, selectedFields?: Set<string>): Promise<void> => {
    requireExportAccess();
    const result = await staffingRequestApi.getAll({ ...params, pageSize: 0 });
    exportAsExcel(result.items, selectedFields);
  },

  exportMyRequestsCsv: async (params?: RequisitionListParams, selectedFields?: Set<string>): Promise<void> => {
    const result = await staffingRequestApi.getMyRequisitions({ ...params, pageSize: 0 });
    exportAsCsv(result.items, selectedFields);
  },

  exportMyRequestsExcel: async (params?: RequisitionListParams, selectedFields?: Set<string>): Promise<void> => {
    const result = await staffingRequestApi.getMyRequisitions({ ...params, pageSize: 0 });
    exportAsExcel(result.items, selectedFields);
  },
};
 
/** For approved requests with multiple HRUC codes, expands to one row per code. */
function expandByHrucCode(reqs: RequisitionRow[]): RequisitionRow[] {
  const rows: RequisitionRow[] = [];
  for (const req of reqs) {
    if (req.hrucCodes) {
      for (const code of req.hrucCodes.split(',').map(c => c.trim()).filter(Boolean)) {
        rows.push({ ...req, hrucCode: code });
      }
    } else {
      rows.push(req);
    }
  }
  return rows;
}

function getActiveHeaders(selectedFields?: Set<string>): ExportCol[] {
  if (!selectedFields || selectedFields.size === 0) return EXPORT_HEADERS;
  return EXPORT_HEADERS.filter(h => selectedFields.has(h.key));
}

function exportAsCsv(reqs: RequisitionRow[], selectedFields?: Set<string>): void {
  if (reqs.length === 0) { toast('No requests match the current filters.'); return; }
  toast('Preparing CSV export…');
  const expanded = expandByHrucCode(reqs);
  const cols = getActiveHeaders(selectedFields);
  const q = (v: string | number | boolean | null | undefined) =>
    `"${String(v ?? '').replaceAll('"', '""')}"`;
  const csv =
    [cols.map(h => q(h.label)), ...expanded.map(r => cols.map(h => q(h.get(r))))].join('\r\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'HRUC_Temporary_Staffing_Requests.csv');
  toast(`CSV export created (${expanded.length} rows)`);
}

function exportAsExcel(reqs: RequisitionRow[], selectedFields?: Set<string>): void {
  if (reqs.length === 0) { toast('No requests match the current filters.'); return; }
  toast('Preparing Excel export…');
  const expanded = expandByHrucCode(reqs);
  const cols = getActiveHeaders(selectedFields);
  const esc = (v: string | number | boolean | null | undefined) =>
    String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const html =
    `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">` +
    `<head><meta charset="UTF-8">` +
    `<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>` +
    `<x:Name>Staffing Requests</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>` +
    `</x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->` +
    `</head><body><table border="1">` +
    `<thead><tr>${cols.map(h => `<th style="font-weight:bold;background:#5b2c91;color:#fff">${esc(h.label)}</th>`).join('')}</tr></thead>` +
    `<tbody>${expanded.map(r =>
      `<tr>${cols.map(h => `<td>${esc(h.get(r))}</td>`).join('')}</tr>`
    ).join('')}</tbody></table></body></html>`;
  triggerDownload(new Blob([html], { type: 'application/vnd.ms-excel' }), 'HRUC_Temporary_Staffing_Requests.xls');
  toast(`Excel export created (${expanded.length} rows)`);
}
 
function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
