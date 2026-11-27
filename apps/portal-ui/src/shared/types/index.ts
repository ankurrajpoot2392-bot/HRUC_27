export interface EntraUserProfile {
  entraObjectId: string;
  displayName: string | null;
  email: string | null;
  userPrincipalName: string | null;
  givenName: string | null;
  surname: string | null;
  department: string | null;
  jobTitle: string | null;
  officeLocation: string | null;
}

export type UserRole =
  | 'Requester'
  | 'FinanceApprover'
  | 'Administrator'
  | 'PodViewer'
  | 'PodRequester';

/** One row from [staffing].[usp_GetUserDetailByPrinciple] — a user has one row per assigned role. */
export interface UserDetailRow {
  userId: number;
  userEmail: string;
  displayName: string | null;
  roleId: number;
  roleCode: string;
  roleName: string;
  useCaseCode: string | null;
}

export interface UserInfo extends Partial<EntraUserProfile> {
  id: string | number;
  name: string;
  username: string;
  role: UserRole;
  appRoles?: string[];
  /** DB identity populated after the post-login /api/users/detail call. */
  dbUserId?: number;
  /** All DB-assigned role rows for this user. */
  dbRoles?: UserDetailRow[];
  /** Currently selected role for this login session. */
  activeRoleCode?: string;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  user: UserInfo;
  profileError?: string | null;
}

export interface ApplicationItem {
  id: number;
  name: string;
  shortName: string;
  description: string;
  iconKey: string;
  isEnabled: boolean;
  phase: string;
}

export interface StaffingRequest {
  id: number;
  requestNumber: string;
  requesterId: string | number;
  requesterName: string;
  department: string;
  costCentre: string;
  requirementType: string;
  requestType: string;
  establishmentNumber: string;
  estimatedCost: number;
  businessJustification: string;
  isUrgent: boolean;
  budgetStatus: string;
  existingAgencyMember?: string | null;
  hourlyRate?: number | null;
  otherReason?: string | null;
  preambleConfirmed: boolean;
  status: string;
  submittedAt: string;
}

export interface CreateStaffingRequestPayload {
  department: string;
  costCentre: string;
  requirementType: string;
  requestType: string;
  establishmentNumber: string;
  estimatedCost: number;
  businessJustification: string;
  isUrgent: boolean;
  budgetStatus: string;
  existingAgencyMember?: string;
  hourlyRate?: number;
  otherReason?: string;
  preambleConfirmed: boolean;
  attachmentPath?: string;
}

export interface DashboardStats {
  totalRequests: number;
  estimatedRequestValue: number;
  departmentsRepresented: number;
  latestRequestNumber: string;
  latestSubmittedAt?: string | null;
}

export interface ApiError {
  success: boolean;
  message: string;
  errors?: string[];
}

// ── Lookup types (populated by GET /api/lookups) ──────────────────────────────

export interface StaffCategoryOption {
  staffCategoryId: number;
  staffCategoryCode: string;
  staffCategoryName: string;
}

export interface ReasonOption {
  reasonId: number;
  reasonCode: string;
  reasonName: string;
  reasonPrefix: string | null;
  establishmentNumberPrefix: string | null;
  establishmentNumberPrefixDescription: string | null;
}

export interface PositionOption {
  positionId: number;
  positionCode: string;
  positionName: string;
  jobGroup: string | null;
  staffCategoryId: number;
}

export interface EstablishmentNumberOption {
  establishmentNumberId: number;
  establishmentNumber: string;
  postNumber: string | null;
  jobTitle: string | null;
  description: string | null;
  isOccupied: boolean;
  department: string | null;
  departmentId: number | null;
  costCentreId: number | null;
}

export interface DepartmentOption {
  departmentId: number;
  departmentCode: string;
  departmentName: string;
}

export interface CostCentreOption {
  costCentreId: number;
  college: string;
  jobCategory: string;
  costCentre: string;
  supplyType: string;
}

/** Maps a Department to an available CostCentre via LocationDepartmentCostCentre.
 *  collegeName = Location.LocationName (the actual campus/college name). */
export interface LocationDeptCostCentreOption {
  departmentId: number;
  costCentreId: number;
  locationCode: string;
  collegeName: string;
}

export interface StatusOption {
  statusId: number;
  statusCode: string;
  statusName: string;
}

export interface FieldTooltipItem {
  fieldKey: string;
  tooltipText: string;
}

export interface LookupData {
  staffCategories: StaffCategoryOption[];
  reasons: ReasonOption[];
  positions: PositionOption[];
  establishmentNumbers: EstablishmentNumberOption[];
  departments: DepartmentOption[];
  costCentres: CostCentreOption[];
  locationDeptCostCentres: LocationDeptCostCentreOption[];
  statuses: StatusOption[];
  tooltips: FieldTooltipItem[];
}

export interface CreateRequisitionPayload {
  departmentId: number;
  costCentreId: number;
  costCentre: string;
  reasonId: number;
  establishmentNumberId: number | null;
  establishmentNumber: string;
  requirementTypeId: number;
  otherReason: string;
  existingAgencyMember: string;
  jobTitle: string;
  weeklyHours: number | null;
  jobCount: number;
  agencyName: string;
  hourlyRate: number | null;
//  businessJustification: string;
  // estimatedCost: number;
  positionId: number;
  preambleConfirmed: boolean;
  isUrgent: boolean;
  startDate: string;
  endDate: string;
  authorisedBy: string;
  comments: string;
  college?: string;
  /** Passed to the API for notification purposes only — not persisted to the DB. */
  requesterName?: string;
  /** Passed to the API for notification purposes only — not persisted to the DB. */
  departmentName?: string;
  attachmentPath?: string;
}

/** Full detail returned by POST /api/requisitions/{id} — [staffing].[usp_Requisition_GetByRequestId]. */
export interface StaffingRequestDetail {
  staffingRequestId: number;
  legacyRequestId: string | null;
  statusName: string;
  requesterPrincipalId: number;
  requesterName: string | null;
  staffCategoryName: string | null;
  positionName: string;
  jobGroup: string | null;
  departmentName: string;
  reasonName: string;
  establishmentNumberPrefix: string | null;
  establishmentNumberPrefixDescription: string | null;
  costCode: string;
  establishmentNumber: string | null;
  requestDate: string | null;
  candidateName: string | null;
  requestDetails: string | null;
  establishmentNumberComment: string | null;
  weeklyHours: number | null;
  jobCount: number;
  startDate: string | null;
  endDate: string | null;
  managerName: string | null;
  isUrgent: boolean;
  submittedUtc: string | null;
  createdUtc: string | null;
  modifiedUtc: string | null;
  requirementTerm: string | null;
  jobTitle: string | null;
  agencyName: string | null;
  comments: string | null;
  authorisedBy: string | null;
  estimatedCost: number | null;
  hrucCode: string | null;
  hrucCodes: string | null;
  locationCode: string | null;
  historyApprovedFrom: string | null;
  historyApprovedTo: string | null;
  historyComments: string | null;
  // Finance decision fields (from latest StaffingRequestApproval record)
  latestDecisionCode: string | null;
  decisionReason: string | null;
  approvedFromDate: string | null;
  approvedToDate: string | null;
  financeReviewerName: string | null;
  financeDecisionUtc: string | null;
  extensionFromDate: string | null;
  extensionToDate: string | null;
  // Rate ranges — not exposed to Requesters
  externalRate: string | null;
  externalRateUnit: string | null;
  internalRate: string | null;
  internalRateUnit: string | null;
}

export type FinanceDecisionCode =
  | 'APPROVE' | 'RETURN' | 'REJECT' | 'OUT_OF_BUDGET' | 'OUTOFBUDGET'
  | 'EXTNS_APPROVE' | 'EXTNS_REJECT';

export interface FinanceDecisionPayload {
  decisionCode: FinanceDecisionCode;
  financeNote?: string;
  decisionReason?: string;
  approvedFromDate?: string;
  approvedToDate?: string;
}

export interface SubmitExtensionPayload {
  extensionFromDate: string;
  extensionToDate: string;
}

export interface FinanceDecisionHistoryItem {
  staffingRequestStatusHistoryId: number;
  decisionCode: string;
  decisionReason?: string | null;
  approvedFromDate?: string | null;
  approvedToDate?: string | null;
  approvedExtensionFromDate?: string | null;
  approvedExtensionToDate?: string | null;
  decisionUtc?: string | null;
  reviewerName?: string | null;
  hasAttachment?: boolean;
}

/** JOIN of [app].[UserNotification] + [app].[Notification] returned by usp_UserNotification_GetByPrincipal. */
export interface NotificationItem {
  userNotificationId:        number;
  notificationId:            number;
  securityPrincipalId:       number;
  isRead:                    boolean;
  readUtc:                   string | null;
  isDismissed:               boolean;
  dismissedUtc:              string | null;
  staffingRequestId:         number;
  staffingRequestApprovalId: number | null;
  notificationType:          string;
  title:                     string;
  message:                   string;
  actionUrl:                 string | null;
  expiresUtc:                string | null;
  createdUtc:                string;
}

/** Pre-fill data passed via location.state when navigating to /temporary-staffing/new for resubmission. */
export interface ResubmitPrefill {
  staffingRequestId:   number;
  originalStatus:      string;
  departmentName:      string;
  staffCategoryName:   string | null;
  reasonName:          string;
  positionName:        string;
  costCentre:          string;
  locationCode?:       string | null;
  establishmentNumber: string | null;
  jobTitle:            string | null;
  candidateName:       string | null;
  weeklyHours:         number | null;
  jobCount:       number;
  agencyName:          string | null;
  startDate:           string | null;
  endDate:             string | null;
  authorisedBy:        string | null;
  comments:            string | null;
  isUrgent:            boolean;
}

/** Query params for paginated/filtered requisition list calls. */
export interface RequisitionListParams {
  page?:            number;
  pageSize?:        number;  // 0 = all rows (used for export)
  dateFilter?:      string;  // today | this_week | this_month | last_3_months
  staffCategoryId?: number;
  search?:          string;
  submittedFrom?:   string;  // YYYY-MM-DD inclusive lower bound on SubmittedUtc (export only)
  submittedTo?:     string;  // YYYY-MM-DD inclusive upper bound on SubmittedUtc (export only)
}

/** Paged result envelope returned by GET /api/requisitions and GET /api/staffing-requests. */
export interface PagedResult<T> {
  items:      T[];
  totalCount: number;
}

/** One row returned by [staffing].[usp_Requisition_GetByPrinciple] — requester's own requests. */
export interface RequisitionRow {
  staffingRequestId: number;
  legacyRequestId: string | null;
  statusName: string;
  requesterPrincipalId: number;
  requesterName: string | null;
  staffCategoryName: string;
  positionName: string;
  departmentName: string;
  reasonName: string;
  costCode: string;
  establishmentNumber: string;
  establishmentNumberPrefix: string | null;
establishmentNumberPrefixDescription: string | null;
  requestDate: string | null;
  candidateName: string | null;
  requestDetails: string | null;
  otherReason: string | null;
  establishmentNumberComment: string | null;
  weeklyHours: number | null;
  jobCount: number;
  startDate: string | null;
  endDate: string | null;
  managerName: string | null;
  isUrgent: boolean;
  submittedUtc: string | null;
  createdUtc: string | null;
  modifiedUtc: string | null;
  requesterEmail: string | null;
  requirementTerm: string | null;
  jobTitle: string | null;
  agencyName: string | null;
  authorizedBy: string | null;
  comments: string | null;
  requestNumber: string | null;
  hrucCode: string | null;
  hrucCodes: string | null;
  historyApprovedFrom: string | null;
  historyApprovedTo: string | null;
  externalRate: string | null;
  externalRateUnit: string | null;
  internalRate: string | null;
  internalRateUnit: string | null;
  jobGroup: string | null;
  locationCode: string | null;
  returnReason: string | null;
  rejectionReason: string | null;
  lastStatusChangedUtc: string | null;
  financeReviewerName: string | null;
  lastFinanceDecisionUtc: string | null;

isRead: Boolean;
extensionApprovedFrom: string | null;
extensionApprovedTo: string | null;

}
