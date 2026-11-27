import type { ApplicationItem, StaffingRequest, UserInfo } from '../../shared/types';
import { getAuthSession } from '../../shared/auth/authSession';

// ─── Applications ─────────────────────────────────────────────────────────
export const MOCK_APPLICATIONS: ApplicationItem[] = [
  {
    id: 1,
    name: 'Temporary & Agency Staffing',
    shortName: 'Temporary Staffing',
    description: 'Phase 1: submit temporary staffing requests, view request history and maintain a central exportable register.',
    iconKey: 'agency',
    isEnabled: true,
    phase: 'Phase 1',
  },
  {
    id: 2,
    name: 'Budget Change Control',
    shortName: 'Budget Change',
    description: 'Future HRUC workflow module — not included in Phase 1.',
    iconKey: 'budget',
    isEnabled: false,
    phase: 'Phase 2',
  },
  {
    id: 3,
    name: 'Mandatory Training Compliance',
    shortName: 'Training Compliance',
    description: 'Future HRUC workflow module — not included in Phase 1.',
    iconKey: 'training',
    isEnabled: false,
    phase: 'Phase 2',
  },
];

// ─── Staffing requests (in-memory, resets on page refresh) ────────────────
let _nextId = 7;
let _nextTsrNum = 3120;
export function nextRequestId() { return _nextId++; }
export function nextRequestNum() { return String(_nextTsrNum++); }

const SEED_REQUESTS: StaffingRequest[] = [
  {
    id: 1,
    requestNumber: 'TSR-3112',
    requesterId: 2,
    requesterName: 'Sarah Johnson',
    department: 'Maths',
    costCentre: 'CC-4102 Maths',
    requirementType: 'Long-term sickness',
    requestType: 'New temporary / agency cover',
    establishmentNumber: 'EST-88421',
    estimatedCost: 18480,
    businessJustification:
      'Cover required for an extended sickness absence to maintain class continuity. The Finance Business Partner has confirmed budget is available.',
    isUrgent: false,
    budgetStatus: 'Discussed with Finance BP — budget available',
    preambleConfirmed: true,
    status: 'Submitted',
    submittedAt: '2026-09-24T09:18:00Z',
  },
  {
    id: 2,
    requestNumber: 'TSR-3104',
    requesterId: 2,
    requesterName: 'Sarah Johnson',
    department: 'Student Services',
    costCentre: 'CC-2204 Student Services',
    requirementType: 'Vacant post cover',
    requestType: 'New temporary / agency cover',
    establishmentNumber: 'EST-66192',
    estimatedCost: 11800,
    businessJustification:
      'Short-term reception cover while permanent recruitment is underway.',
    isUrgent: false,
    budgetStatus: 'Discussed with Finance BP — budget available',
    preambleConfirmed: true,
    status: 'Submitted',
    submittedAt: '2026-09-18T11:12:00Z',
  },
  {
    id: 3,
    requestNumber: 'TSR-3097',
    requesterId: 3,
    requesterName: 'Marcus Williams',
    department: 'SEND',
    costCentre: 'CC-6201 SEND',
    requirementType: 'High-needs / LCSA / LSA requirement',
    requestType: 'New temporary / agency cover',
    establishmentNumber: 'EST-77340',
    estimatedCost: 12600,
    businessJustification:
      'Additional support required for a high-needs learner with an agreed support plan.',
    isUrgent: true,
    budgetStatus: 'Requires Finance confirmation',
    preambleConfirmed: true,
    status: 'Submitted',
    submittedAt: '2026-09-17T14:04:00Z',
  },
  {
    id: 4,
    requestNumber: 'TSR-3086',
    requesterId: 3,
    requesterName: 'Marcus Williams',
    department: 'Science',
    costCentre: 'CC-4320 Science',
    requirementType: 'Vacant post cover',
    requestType: 'New temporary / agency cover',
    establishmentNumber: 'EST-73019',
    estimatedCost: 21420,
    businessJustification:
      'Temporary cover while permanent recruitment completes.',
    isUrgent: false,
    budgetStatus: 'Discussed with Finance BP — budget available',
    preambleConfirmed: true,
    status: 'Submitted',
    submittedAt: '2026-09-12T10:26:00Z',
  },
  {
    id: 5,
    requestNumber: 'TSR-3071',
    requesterId: 3,
    requesterName: 'Marcus Williams',
    department: 'Creative Arts',
    costCentre: 'CC-5177 Creative Arts',
    requirementType: 'Additional portfolio hours / student numbers',
    requestType: 'New temporary / agency cover',
    establishmentNumber: 'Not applicable',
    estimatedCost: 9700,
    businessJustification:
      'Additional portfolio hours requested following enrolment growth.',
    isUrgent: false,
    budgetStatus: 'Requires Finance confirmation',
    preambleConfirmed: true,
    status: 'Submitted',
    submittedAt: '2026-09-09T15:42:00Z',
  },
  {
    id: 6,
    requestNumber: 'TSR-3059',
    requesterId: 3,
    requesterName: 'Marcus Williams',
    department: 'SEND',
    costCentre: 'CC-6201 SEND',
    requirementType: 'High-needs / LCSA / LSA requirement',
    requestType: 'Extend an existing agency member',
    establishmentNumber: 'EST-77118',
    estimatedCost: 6400,
    businessJustification:
      'Extension required to maintain learner support continuity.',
    existingAgencyMember: 'Jamie Cole',
    hourlyRate: 28.5,
    isUrgent: false,
    budgetStatus: 'Discussed with Finance BP — budget available',
    preambleConfirmed: true,
    status: 'Submitted',
    submittedAt: '2026-09-02T08:10:00Z',
  },
];

export const MOCK_REQUESTS: StaffingRequest[] = SEED_REQUESTS.map(r => ({ ...r }));

export function resetMockData(): void {
  MOCK_REQUESTS.length = 0;
  SEED_REQUESTS.forEach(r => MOCK_REQUESTS.push({ ...r }));
  _nextId = 7;
  _nextTsrNum = 3120;
}

// ─── Helpers ──────────────────────────────────────────────────────────────
export function getCurrentUserId(): UserInfo['id'] | null {
  return getAuthSession()?.user.id ?? null;
}

export function getCurrentUserRole(): string {
  return getAuthSession()?.user.role ?? '';
}
