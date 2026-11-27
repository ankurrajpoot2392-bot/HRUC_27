import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { staffingRequestApi } from '../api/staffingRequestApi';
import { getLookups } from '../api/lookupApi';
import type { DepartmentOption, EstablishmentNumberOption, LookupData, CreateRequisitionPayload, ResubmitPrefill } from '../../../shared/types';
import { useAuth } from '../../../shared/auth/useAuth';
import { getStaffingAccess } from '../staffingAccess';
import { getDepartmentCostCentreOptions, type CostCentreLocationOption } from '../costCentreOptions';

const EMPTY: LookupData = {
  staffCategories: [], reasons: [], positions: [],
  establishmentNumbers: [], departments: [], costCentres: [],
  locationDeptCostCentres: [], statuses: [], tooltips: [],
};

const controlCls = 'mt-1.5 h-11 w-full min-w-0 rounded-lg border border-solid border-[#d1d5db] bg-white px-3 text-sm text-[#374151] transition-colors focus-visible:border-[#402060] focus-visible:outline-2 focus-visible:outline-[#402060]';
const labelCls   = 'block text-sm font-medium text-[#374151]';


// ── Reusable autocomplete combobox ────────────────────────────────────────────

interface ComboItem {
  id: number;
  selectionKey?: string;
  primary: string;
  secondary?: string;
  tertiary?: string;
}

interface ComboboxProps {
  id: string;
  items: ComboItem[];
  value: string;
  selectedId: number | null;
  selectedKey?: string;
  open: boolean;
  containerRef: React.RefObject<HTMLDivElement>;
  onChange: (val: string) => void;
  onSelect: (item: ComboItem) => void;
  onFocus: () => void;
  placeholder?: string;
  noMatchMessage?: string;
}

const Combobox: React.FC<ComboboxProps> = ({
  id, items, value, selectedId, selectedKey, open, containerRef,
  onChange, onSelect, onFocus, placeholder, noMatchMessage,
}) => (
  <div ref={containerRef} className="relative mt-1.5">
    <input
      id={id}
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      onFocus={onFocus}
      placeholder={placeholder}
      autoComplete="off"
      role="combobox"
      aria-expanded={open && (items.length > 0 || value.trim().length > 0)}
      aria-haspopup="listbox"
      aria-autocomplete="list"
      aria-controls={`${id}-listbox`}
      className="h-11 w-full min-w-0 rounded-lg border border-solid border-[#d1d5db] bg-white px-3 text-sm text-[#374151] transition-colors focus-visible:border-[#402060] focus-visible:outline-2 focus-visible:outline-[#402060]"
    />
    {open && items.length > 0 && (
      <ul
        id={`${id}-listbox`}
        role="listbox"
        aria-label="Options"
        className="absolute z-20 mt-1 max-h-56 w-full list-none overflow-auto rounded-lg border border-solid border-[#d1d5db] bg-white p-0 shadow-lg"
      >
        {items.map(item => (
          <li
            key={item.selectionKey ?? item.id}
            role="option"
            aria-selected={selectedKey !== undefined ? selectedKey === item.selectionKey : selectedId === item.id}
            onMouseDown={e => { e.preventDefault(); onSelect(item); }}
            className={`cursor-pointer px-3 py-2.5 text-sm transition-colors hover:bg-[#f5f3ff] ${
              (selectedKey !== undefined ? selectedKey === item.selectionKey : selectedId === item.id) ? 'bg-[#ede9fe]' : ''
            }`}
          >
            <span className="font-semibold text-[#253354]">{item.primary}</span>
            {item.secondary && <span className="ml-2 text-xs text-[#6b7280]">{item.secondary}</span>}
            {item.tertiary  && <span className="ml-1 text-[10px] text-[#9ca3af]">· {item.tertiary}</span>}
          </li>
        ))}
      </ul>
    )}
    {open && value.trim().length > 0 && items.length === 0 && (
      <div className="absolute z-20 mt-1 w-full rounded-lg border border-solid border-[#d1d5db] bg-white px-3 py-3 text-sm text-[#9ca3af] shadow-lg">
        {noMatchMessage ?? `No results match "${value}"`}
      </div>
    )}
  </div>
);

// ── Field hint tooltip ────────────────────────────────────────────────────────

const FieldHint: React.FC<{ text: string }> = ({ text }) => {
  if (!text.trim()) return null;

  return (
    <span className="group/hint relative ml-1.5 inline-flex align-middle">
      <button
        type="button"
        aria-label="Field guidance"
        className="flex size-[15px] items-center justify-center rounded-full border border-solid border-[#9ca3af] text-[9px] font-bold leading-none text-[#6b7280] transition-colors hover:border-[#402060] hover:bg-[#f5f3ff] hover:text-[#402060] focus-visible:outline-2 focus-visible:outline-[#402060]"
      >
        ?
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-56 -translate-x-1/2 rounded-lg bg-[#1a1a2e] px-3 py-2 text-xs leading-relaxed text-white opacity-0 shadow-lg transition-opacity group-hover/hint:opacity-100 group-focus-within/hint:opacity-100"
      >
        {text}
        <span
          className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-solid border-transparent border-t-[#1a1a2e]"
          aria-hidden="true"
        />
      </span>
    </span>
  );
};

// ── Component ─────────────────────────────────────────────────────────────────

const NewStaffingRequest: React.FC = () => {
  const { user } = useAuth();
  const { canCreateRequests, canSelectAnyDepartment } = getStaffingAccess(user);
  const navigate  = useNavigate();
  const location  = useLocation();
  const prefill   = (location.state as { prefill?: ResubmitPrefill } | null)?.prefill ?? null;

  const [lookups, setLookups]               = useState<LookupData>(EMPTY);
  const tip = (fieldKey: string): string =>
  lookups.tooltips?.find(item => item.fieldKey === fieldKey)?.tooltipText ?? '';
  const [lookupsLoading, setLookupsLoading] = useState(true);
  const [lookupsError, setLookupsError]     = useState('');

  // Form state
  const [departmentId, setDepartmentId]           = useState(0);
  const [lockedDepartment, setLockedDepartment]   = useState<DepartmentOption | null>(null);
  const [deptFromProfile, setDeptFromProfile]     = useState(false);
  const [requirementTypeId, setRequirementTypeId] = useState(0);
  const [reasonId, setReasonId]                   = useState(0);
  const [otherReason, setOtherReason]             = useState('');
 // const [justification, setJustification]         = useState('Temporary cover is required to maintain service continuity. The staffing need and budget position have been discussed with the Finance Business Partner.');
  // const [estimatedCost, setEstimatedCost]         = useState('12000');
  const [positionId, setPositionId]               = useState(0);
  const [preamble, setPreamble]                   = useState(true);
  const [urgent, setUrgent]                       = useState(false);
  const [loading, setLoading]                     = useState(false);
  const [error, setError]                         = useState('');
  const [submittedId, setSubmittedId]             = useState<number | null>(null);
  const [submittedRef, setSubmittedRef]           = useState('');
  
  const [jobTitle, setJobTitle]           = useState('');
  const [candidateName, setCandidateName] = useState('');
  const [weeklyHours, setWeeklyHours]     = useState('');
  const [jobCount, setStaffQuantity] = useState('1');
  const [agencyInput, setAgencyInput]           = useState('');
  const [agencySelectedId, setAgencySelectedId] = useState<number | null>(null);
  const [agencyOpen, setAgencyOpen]             = useState(false);
  const agencyRef                               = useRef<HTMLDivElement>(null);
  const [startDate, setStartDate]         = useState('');
  const [endDate, setEndDate]             = useState('');
  const [authorisedBy, setAuthorisedBy]   = useState('');
  const [comments, setComments]           = useState('');
  const [dateError, setDateError]   = useState('');
  const [isPrefilled, setIsPrefilled] = useState(false);
  const [attachmentFile, setAttachmentFile]   = useState<File | null>(null);
  const [attachmentError, setAttachmentError] = useState('');

  // Cost centre autocomplete
  const [ccInput, setCcInput]       = useState('');
  const [selectedCC, setSelectedCC] = useState<CostCentreLocationOption | null>(null);
  const [ccOpen, setCcOpen]         = useState(false);
  const ccRef                       = useRef<HTMLDivElement>(null);

  // Establishment number autocomplete
  const [estInput, setEstInput]       = useState('');
  const [selectedEst, setSelectedEst] = useState<EstablishmentNumberOption | null>(null);
  const [estOpen, setEstOpen]         = useState(false);
  const estRef                        = useRef<HTMLDivElement>(null);

  const selectedReason = reasonId > 0 ? lookups.reasons.find(r => r.reasonId === reasonId) : undefined;
  const isOther = selectedReason?.reasonCode === 'OTHER';
  const estPrefix = selectedReason?.establishmentNumberPrefix?.trim() ?? null;

  const isOutOfBudgetResubmit =
    !!prefill?.staffingRequestId &&
    prefill.originalStatus.toLowerCase() === 'awaiting business justification';

  // Keep each location for a cost centre as a separate department-scoped option.
  const availableCostCentres = useMemo(
    () => getDepartmentCostCentreOptions(departmentId, lookups.costCentres, lookups.locationDeptCostCentres),
    [departmentId, lookups.costCentres, lookups.locationDeptCostCentres],
  );

  // Cost centre suggestions
  const ccSuggestions = useMemo((): ComboItem[] => {
    const q     = ccInput.trim().toLowerCase();
    const qNorm = q.replace(/\s*-\s*/g, '-'); // normalise "410 - 110" → "410-110"
    const source = !q
      // ? availableCostCentres.slice(0, 10)
      ? availableCostCentres
      : availableCostCentres
          .filter(cc => {
            const locCode = cc.locationCode.toLowerCase();
            return (
              cc.costCentre.toLowerCase().includes(q) ||
              cc.jobCategory.toLowerCase().includes(q) ||
              cc.supplyType.toLowerCase().includes(q) ||
              locCode.includes(q) ||
              (locCode ? `${cc.costCentre.toLowerCase()}-${locCode}`.includes(qNorm) : false)
            );
          });
          // .slice(0, 20);
    return source.map(cc => {
      const locCode = cc.locationCode;
      return {
        id: cc.costCentreId,
        selectionKey: cc.selectionKey,
        primary: locCode ? `${cc.costCentre}-${locCode}` : cc.costCentre,
        secondary: cc.jobCategory || undefined,
        tertiary: cc.supplyType || undefined,
      };
    });
  }, [ccInput, availableCostCentres]);

  // Establishment numbers filtered to the selected department + cost centre
  const deptEstNumbers = useMemo(() => {
    const ccId = selectedCC?.costCentreId ?? null;
    if (!departmentId) return lookups.establishmentNumbers;
    return lookups.establishmentNumbers.filter(en =>
      en.departmentId === departmentId &&
      (ccId === null || en.costCentreId === null || en.costCentreId === ccId)
    );
  }, [departmentId, selectedCC, lookups.establishmentNumbers]);

  // Establishment number suggestions (department-scoped)
  const estSuggestions = useMemo((): ComboItem[] => {
    const q = estInput.trim().toLowerCase();
    const source = !q
      // ? deptEstNumbers.slice(0, 10)
      ? deptEstNumbers
      : deptEstNumbers
          .filter(en => {
            const num = (en.establishmentNumber ?? en.postNumber ?? '').toLowerCase();
            return (
              num.includes(q) ||
              (en.jobTitle ?? '').toLowerCase().includes(q)
            );
          });
          // .slice(0, 20);
    return source.map(en => ({
      id:        en.establishmentNumberId,
      primary:   en.establishmentNumber ?? en.postNumber ?? '—',
      secondary: en.jobTitle ?? en.description ?? undefined,
    }));
  }, [estInput, deptEstNumbers]);

  // Show warning when the user has typed something, closed the dropdown, and made no selection.
  // Using !estOpen (not estSuggestions.length === 0) so the warning also fires when partial
  // input like "14" produces suggestions that don't match the typed number (e.g. shows "914").
  const estNotFound =
    estInput.trim().length > 0 &&
    selectedEst === null &&
    !/^not applicable$/i.test(estInput.trim()) &&
    !estOpen;

  useEffect(() => {
    // Pass the Entra department so the SP filters to just that one row.
    // If no Entra dept (or no match in DB), the SP returns all departments
    // and we lock the field to the HC_BHSB fallback below.
    console.log('[NewStaffingRequest] Entra department:', user?.department);
    getLookups(canSelectAnyDepartment?undefined: user?.department?.trim() || undefined)
      .then(data => {
        setLookups(data);
         
        if (data.departments.length) {
  if (canSelectAnyDepartment) {
    // Cross Department Requester
    // Initially select the user's own department if available.
    const profileDepartment = data.departments.find(
      dept =>
        dept.departmentName.trim().toLowerCase() ===
        user?.department?.trim().toLowerCase()
    );

    const initialDepartment =
      profileDepartment ?? data.departments[0];

    setDepartmentId(initialDepartment.departmentId);
    setLockedDepartment(null);
    setDeptFromProfile(false);
  } else {
    // Normal Requester: preserve existing behaviour.
    const dept = data.departments[0];

    setDepartmentId(dept.departmentId);
    setLockedDepartment(dept);

    setDeptFromProfile(
      !!user?.department?.trim() &&
      dept.departmentName.trim().toLowerCase() ===
        user.department.trim().toLowerCase()
    );
  }
}
        if (data.staffCategories.length) {
          const termTime = data.staffCategories.find(sc => sc.staffCategoryName.trim().toLowerCase() === 'term time only');
          setRequirementTypeId((termTime ?? data.staffCategories[0]).staffCategoryId);
        }
        if (data.reasons.length) setReasonId(data.reasons[0].reasonId);
        if (data.positions.length) {
          const manager = data.positions.find(p => p.positionName.trim().toLowerCase() === 'manager');
          setPositionId((manager ?? data.positions[0]).positionId);
        }

        // ── Pre-fill for resubmission ──────────────────────────────────────
        if (prefill) {
          const dept = data.departments.find(d => d.departmentName === prefill.departmentName);
          if (dept) setDepartmentId(dept.departmentId);

          if (prefill.staffCategoryName) {
            const cat = data.staffCategories.find(sc => sc.staffCategoryName === prefill.staffCategoryName);
            if (cat) setRequirementTypeId(cat.staffCategoryId);
          }

          // "Other ( text )" → match reason by "Other", extract text
          const otherMatch = prefill.reasonName.match(/^other\s*\(\s*(.*?)\s*\)$/i);
          const plainName  = otherMatch ? 'Other' : prefill.reasonName;
          const reason     = data.reasons.find(r => r.reasonName.toLowerCase() === plainName.toLowerCase());
          if (reason) { setReasonId(reason.reasonId); if (otherMatch) setOtherReason(otherMatch[1]); }

          const pos = data.positions.find(p => p.positionName === prefill.positionName);
          if (pos) setPositionId(pos.positionId);

          const ccOptions = getDepartmentCostCentreOptions(
            dept?.departmentId ?? data.departments[0]?.departmentId ?? 0,
            data.costCentres,
            data.locationDeptCostCentres,
          ).filter(c => c.costCentre === prefill.costCentre);
          const cc = ccOptions.find(c => c.locationCode === prefill.locationCode) ?? ccOptions[0];
          if (cc) {
            setSelectedCC(cc);
            const locCode = cc.locationCode;
            setCcInput(locCode ? `${cc.costCentre}-${locCode}` : cc.costCentre);
          }
          let prefilledEst: EstablishmentNumberOption | null = null;
          if (prefill.establishmentNumber) {
            prefilledEst = data.establishmentNumbers.find( e =>
                  (e.establishmentNumber ?? e.postNumber) === prefill.establishmentNumber ) ?? null;
            if (prefilledEst) {
              setSelectedEst(prefilledEst);
              setEstInput( prefilledEst.establishmentNumber ?? prefilledEst.postNumber ?? '' ); }
               else { setEstInput(prefill.establishmentNumber);
            }
          }
          // Prefer the reference-list job title when a valid record exists.
          setJobTitle(prefilledEst?.jobTitle ?? prefill.jobTitle ?? '' );
          setCandidateName(prefill.candidateName ?? '');
          setWeeklyHours(prefill.weeklyHours != null ? String(prefill.weeklyHours) : '');
          setStaffQuantity(prefill.jobCount > 0 ? String(prefill.jobCount) : '1');

          const agency = prefill.agencyName ?? '';
          setAgencyInput(agency);
          setAgencySelectedId(agency.toLowerCase() === 'reed' ? 1 : null);

          setStartDate(prefill.startDate ? prefill.startDate.split('T')[0] : '');
          setEndDate(prefill.endDate   ? prefill.endDate.split('T')[0]   : '');
          setAuthorisedBy(prefill.authorisedBy ?? '');
          setComments(prefill.comments ?? '');
          setUrgent(prefill.isUrgent);
          setIsPrefilled(true);
        }
      })
      .catch(err => setLookupsError(err instanceof Error ? err.message : 'Could not load form options.'))
      .finally(() => setLookupsLoading(false));
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ccRef.current     && !ccRef.current.contains(e.target as Node))     setCcOpen(false);
      if (estRef.current    && !estRef.current.contains(e.target as Node))    setEstOpen(false);
      if (agencyRef.current && !agencyRef.current.contains(e.target as Node)) setAgencyOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!canCreateRequests)  { setError('Please sign in as a Requester to submit a request.'); return; }
    if (!departmentId)       { setError('Please select a department.'); return; }
    if (!requirementTypeId)  { setError('Please select a staffing requirement type.'); return; }
    if (!reasonId)           { setError('Please select a reason.'); return; }
    if (isOther && !otherReason.trim()) { setError('Please specify the other reason for agency cover.'); return; }
    if (!positionId)         { setError('Please select a job category.'); return; }

    if (!selectedCC) {
      setError('Please select a cost centre from the list.');
      return;
    }

    const estVal = estInput.trim();
    if (!estVal) {
      setError('Establishment number is required. Enter a code or "Not applicable".');
      return;
    }
    // Use the canonical DB value when matched, otherwise use what the user typed
    const normalisedEst = /^not applicable$/i.test(estVal)
      ? 'Not applicable'
      : (selectedEst?.establishmentNumber ?? estVal);

    if (!jobTitle.trim())       { setError('Job title of the required agency postholder is required.'); return; }
    if (!weeklyHours || isNaN(parseFloat(weeklyHours)) || parseFloat(weeklyHours) <= 0) {
      setError('Required hours per week is required.'); return;
    }
    const parsedQty = parseInt(jobCount, 10);
    if (!jobCount || isNaN(parsedQty) || parsedQty < 1 || parsedQty > 500 || !Number.isInteger(parsedQty)) {
      setError('Staff quantity must be a whole number between 1 and 500.'); return;
    }
    if (!agencyInput.trim()) {
      setError('Please enter the agency name.');
      return;
}
    //if (!justification.trim()) { setError('Business justification is required.'); return; }
    // From Date required
if (!startDate) {
  setDateError('Agency required from date is required.');
  return;
}

// To Date required
if (!endDate) {
  setDateError('Agency required to date is required.');
  return;
}

// From Date must be >= 01-01-2000
if (startDate < '2000-01-01') {
  setDateError('From Date cannot be earlier than 01-01-2000.');
  return;
}

// To Date must be > 01-01-2000
if (endDate <= '2000-01-01') {
  setDateError('To Date must be later than 01-01-2000.');
  return;
}

// To Date must be greater than From Date
if (endDate <= startDate) {
  setDateError('To Date must be later than From Date. Both dates cannot be the same.');
  return;
}

setDateError('');
    if (!authorisedBy.trim())  { setError('Authorised by Head of School/Service is required.'); return; }
    if (isOutOfBudgetResubmit && !attachmentFile) {
      setAttachmentError('Please attach the approved Business Justification document before resubmitting.');
      return;
    }

    // const cost = parseFloat(estimatedCost);
    // if (isNaN(cost) || cost < 0) { setError('Please enter a valid estimated cost.'); return; }

    const selectedDept = lookups.departments.find(d => d.departmentId === departmentId);

    // Use the college belonging to the selected cost centre/location pair.
    const collegeName = selectedCC.college;

    const payload: CreateRequisitionPayload = {
      departmentId,
      costCentreId:          selectedCC.costCentreId,
      costCentre:            selectedCC.costCentre,
      college:               collegeName,
      reasonId,
      establishmentNumberId: selectedEst?.establishmentNumberId ?? null,
      establishmentNumber:   normalisedEst,
      requirementTypeId,
      otherReason:           isOther ? otherReason : '',
      existingAgencyMember:  candidateName.trim(),
      jobTitle:              jobTitle.trim(),
      weeklyHours:           weeklyHours ? parseFloat(weeklyHours) : null,
      jobCount:         parseInt(jobCount, 10) || 1,
      agencyName:            agencyInput.trim(),
      hourlyRate:            null,
      //businessJustification: justification,
      // estimatedCost:         cost,
      positionId,
      preambleConfirmed:     preamble,
      isUrgent:              urgent,
      startDate,
      endDate,
      authorisedBy:          authorisedBy.trim(),
      comments:              comments.trim(),
      requesterName:         user?.name ?? '',
      departmentName:        selectedDept?.departmentName ?? '',
    };

    setLoading(true);
    try {
      if (attachmentFile) {
        try {
          payload.attachmentPath = await staffingRequestApi.uploadAttachment(attachmentFile);
        } catch (uploadErr) {
          setError(uploadErr instanceof Error ? uploadErr.message : 'File upload failed. Please try again.');
          setLoading(false);
          return;
        }
      }

      const result = prefill?.staffingRequestId
        ? await staffingRequestApi.resubmitRequisition(prefill.staffingRequestId, payload)
        : await staffingRequestApi.createRequisition(payload);
      setSubmittedId(result.staffingRequestId);
      setSubmittedRef(result.requestNumber);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit request. Please try again.');
    } finally {
      setLoading(false);
    }


  };

  if (lookupsLoading) {
    return <div className="flex items-center justify-center py-20 text-sm text-[#888]">Loading form options…</div>;
  }

  if (lookupsError) {
    return (
      <div className="rounded-xl border border-solid border-[#fca5a5] bg-[#fef2f2] px-5 py-4 text-sm text-[#b91c1c]" role="alert">
        {lookupsError}
      </div>
    );
  }

  if (submittedId !== null) {
    const requestRef = submittedRef || `TSR-${String(submittedId).padStart(5, '0')}`;
    return (
      <section className="flex flex-1 flex-col items-center justify-center py-16" aria-labelledby="success-heading">
        <div className="w-full max-w-lg rounded-2xl border border-solid border-[#bbf7d0] bg-white p-8 shadow-[0_4px_24px_rgba(0,0,0,0.07)] text-center">
          {/* Icon */}
          <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-[#dcfce7]">
            <svg className="size-8 text-[#16a34a]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="m5 12 5 5L20 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          {/* Heading */}
          <h1 id="success-heading" className="mt-0 mb-2 text-xl font-semibold text-[#1a1a2e]">
            {prefill?.staffingRequestId ? 'Request Resubmitted Successfully' : 'Request Submitted Successfully'}
          </h1>
          <p className="mb-6 text-sm text-[#6b7280]">
            {prefill?.staffingRequestId
              ? 'Your staffing request has been resubmitted and is awaiting finance review.'
              : 'Your staffing request has been submitted and added to the register.'}
          </p>

          {/* Request ID badge */}
          <div className="mb-8 inline-flex items-center gap-2.5 rounded-xl border border-solid border-[#bbf7d0] bg-[#f0fdf4] px-5 py-3">
            {/* <svg className="size-4 shrink-0 text-[#16a34a]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="3" /><path d="M8 12h8M8 8h5M8 16h3" strokeLinecap="round" />
            </svg> */}
            <div className="text-left">
              <p className="text-[10px] font-medium uppercase tracking-widest text-[#16a34a]">Request ID</p>
              <p className="text-lg font-bold leading-tight text-[#166534]">{requestRef}</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => navigate('/temporary-staffing/requests', { state: { newId: submittedId } })}
              className="min-h-[46px] rounded-lg bg-[#402060] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#35134f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]"
            >
              View All Requests
            </button>
            <button
              type="button"
              onClick={() => {
                setSubmittedId(null); setSubmittedRef('');
                setError('');
                setJobTitle(''); setCandidateName(''); setWeeklyHours(''); setStaffQuantity('1');
                setAgencyInput(''); setAgencySelectedId(null); setStartDate(''); setEndDate('');
                setAuthorisedBy(''); setComments(''); setOtherReason('');
                setCcInput(''); setSelectedCC(null);
                setEstInput(''); setSelectedEst(null);
                setJobTitle('');
              }}
              className="min-h-[46px] rounded-lg border border-solid border-[#69468f] bg-white px-6 py-2.5 text-sm font-medium text-[#402060] transition-colors hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]"
            >
              Submit Another Request
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="flex flex-1 flex-col" aria-labelledby="form-heading">
      <h1 id="form-heading" className="mt-0 mb-6 text-[22px] font-semibold leading-tight text-[#1a1a2e]">
        Add Staffing Request
      </h1>

      {isPrefilled && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-solid border-[#bfdbfe] bg-[#eff6ff] px-4 py-3 text-sm text-[#1d4ed8]">
          <svg className="mt-0.5 size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
          <p className="m-0"><strong>Resubmission:</strong> This form has been pre-filled from your previous request. Review all fields and make any necessary updates before submitting.</p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>

        {/* ══ Section 1: Request Context ══ */}
        <h2 className="mt-0 mb-3 text-base font-semibold text-[#374151]">1.) Request Context</h2>
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 rounded-xl border border-solid border-[#e5e7eb] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] sm:grid-cols-2 xl:grid-cols-4 2xl:gap-x-10 2xl:p-7">

          {/* Department */}
          
{/* Department */}
<div>
  <label className={labelCls}>
    Department / School
    <span className="text-[#e53e3e]">*</span>
    <FieldHint text={tip('department')} />
  </label>

  {canSelectAnyDepartment ? (
    <select
      value={departmentId || ''}
      onChange={e => {
        const newDepartmentId = Number(e.target.value);

        setDepartmentId(newDepartmentId);

        // Clear selections belonging to previous department.
        setSelectedCC(null);
        setCcInput('');
        setSelectedEst(null);
        setEstInput('');
        setJobTitle('');
      }}
      className={controlCls}
    >
      <option value="">Select Department / School</option>

      {lookups.departments.map(dept => (
        <option
          key={dept.departmentId}
          value={dept.departmentId}
        >
          {dept.departmentName}
        </option>
      ))}
    </select>
  ) : (
    <div className="mt-1.5 flex h-11 items-center gap-2 rounded-lg border border-solid border-[#c4b5fd] bg-[#f5f3ff] px-3 text-sm">
      <svg
        className="size-4 shrink-0 text-[#7c3aed]"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>

      <span className="flex-1 truncate font-medium text-[#374151]">
        {lockedDepartment?.departmentName ?? '—'}
      </span>

      {deptFromProfile && (
        <span className="shrink-0 rounded-full bg-[#ede9fe] px-2 py-0.5 text-[10px] font-semibold text-[#6d28d9]">
          From profile
        </span>
      )}
    </div>
  )}
</div>


          {/* Cost centre */}
          <div>
            <label htmlFor="cc-input" className={labelCls}>
              Cost Centre <span className="text-[#e53e3e]">*</span>
              <FieldHint text={tip('costCentre')} />
            </label>
            <Combobox
              id="cc-input"
              items={ccSuggestions}
              value={ccInput}
              selectedId={selectedCC?.costCentreId ?? null}
              selectedKey={selectedCC?.selectionKey}
              open={ccOpen}
              containerRef={ccRef}
              placeholder="Search cost centre…"
              noMatchMessage={`No cost centres match "${ccInput}"`}
              onChange={val => { setCcInput(val); setSelectedCC(null); setCcOpen(true); }}
              onSelect={item => {
                const cc = availableCostCentres.find(c => c.selectionKey === item.selectionKey)!;
                const locCode = cc.locationCode;
                setSelectedCC(cc);
                setCcInput(locCode ? `${cc.costCentre}-${locCode}` : cc.costCentre);
                setCcOpen(false);
                setEstInput(''); setSelectedEst(null);
                setJobTitle('');
              }}
              onFocus={() => setCcOpen(true)}
            />
          </div>

          {/* Staffing requirement */}
          <label className={labelCls}>
            Staffing Requirement / Type <span className="text-[#e53e3e]">*</span>
            <FieldHint text={tip('costCentre')} />
            <select value={requirementTypeId} onChange={e => setRequirementTypeId(Number(e.target.value))} className={controlCls}>
              {lookups.staffCategories.map(sc => (
                <option key={sc.staffCategoryId} value={sc.staffCategoryId}>{sc.staffCategoryName}</option>
              ))}
            </select>
          </label>

          {/* Reason */}
          <label className={labelCls}>
            Reason for Agency Cover <span className="text-[#e53e3e]">*</span>
            <FieldHint text={tip('reasonForAgencyCover')} />
            <select value={reasonId} onChange={e => setReasonId(Number(e.target.value))} className={controlCls}>
              {lookups.reasons.map(r => (
                <option key={r.reasonId} value={r.reasonId}>{r.reasonName}</option>
              ))}
            </select>
          </label>

          {/* Establishment number — spans 2 cols */}
          <div className="sm:col-span-2">
            <label htmlFor="est-input" className={labelCls}>
              Establishment Number <span className="text-[#e53e3e]">*</span>
              <FieldHint text={tip('establishmentNumber')} />
            </label>
            <div className="mt-1.5 flex items-start gap-2">
              {estPrefix && (
                <div
  title={selectedReason?.establishmentNumberPrefixDescription ?? ""}
  className="flex h-11 shrink-0 items-center justify-center rounded-lg border border-solid border-[#a78bfa] bg-[#ede9fe] px-3 text-sm font-bold tracking-wide text-[#6d28d9]"
  aria-label={`Classification prefix: ${estPrefix}`}
>
  {estPrefix}
</div>
              )}
              <div className="min-w-0 flex-1 -mt-1.5">
                <Combobox
                  id="est-input"
                  items={estSuggestions}
                  value={estInput}
                  selectedId={selectedEst?.establishmentNumberId ?? null}
                  open={estOpen}
                  containerRef={estRef}
                  placeholder='Search establishment number or type "Not applicable"…'
                  noMatchMessage={`No establishment numbers match "${estInput}"`}
                  onChange={val => { setEstInput(val);
                    const searchValue = val.trim().toLowerCase();
                    // Check whether the entered number exactly matches a reference record.
                    const matchedEst = deptEstNumbers.find(en => {
                      const number = ( en.establishmentNumber ?? en.postNumber ?? '' ).trim().toLowerCase();
                      return number === searchValue;
                    });
                    if (matchedEst && searchValue !== 'not applicable') {
                      setSelectedEst(matchedEst);
                      setJobTitle(matchedEst.jobTitle ?? '');
                      setEstOpen(false); } 
                      else { setSelectedEst(null);
                      setJobTitle(''); setEstOpen(true);
                    }
                  }}
                  onSelect={item => {
                    const en = deptEstNumbers.find(n => n.establishmentNumberId === item.id) ?? null;
                    setSelectedEst(en);
                    setEstInput(item.primary);
                    // Automatically populate the corresponding job title.
                    setJobTitle(en?.jobTitle ?? '');
                    setEstOpen(false);
                  }}
                  onFocus={() => setEstOpen(true)}
                />
              </div>
            </div>
            {estNotFound && (
              <div className="mt-2 flex gap-2.5 rounded-lg border border-solid border-[#fcd34d] bg-[#fffbeb] px-3 py-3" role="alert">
                <svg className="mt-0.5 size-4 shrink-0 text-[#d97706]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>
                </svg>
                <div className="min-w-0 text-xs leading-relaxed">
                  <p className="font-semibold text-[#92400e]">Establishment Number not found</p>
                  <p className="mt-0.5 text-[#78350f]">The Establishment Number entered was not found in the current reference list. Please check that the number is correct.
If the number is correct but not available in the reference list, you can still submit your request.</p>
                </div>
              </div>
            )}
          </div>

          {/* Budget position */}
          <label className={labelCls}>
            Job Category <span className="text-[#e53e3e]">*</span>
            <FieldHint text={tip('topLevelPosition')} />
            <select value={positionId} onChange={e => setPositionId(Number(e.target.value))} className={controlCls}>
              <option value={0} disabled>Select position…</option>
              {lookups.positions.map(p => (
                <option key={p.positionId} value={p.positionId}>
                  {p.jobGroup ? `${p.positionName} - ${p.jobGroup}` : p.positionName}
                </option>
              ))}
            </select>
          </label>

          {/* Estimated cost */}
          {/* <label className={labelCls}>
            Estimated Cost / Budget Impact (£)
            <input
              type="number"
              value={estimatedCost}
              onChange={e => setEstimatedCost(e.target.value)}
              placeholder="e.g. 12000"
              min="0"
              step="100"
              className={controlCls}
            />
          </label> */}

          {/* Other reason — full-width, conditional */}
          {isOther && (
            <label className="col-span-full block text-sm font-medium text-[#374151]">
              Please specify the other reason <span className="text-[#e53e3e]">*</span>
              <FieldHint text={tip('otherReason')} />
              <input
                type="text"
                value={otherReason}
                onChange={e => setOtherReason(e.target.value)}
                placeholder="Describe the reason for agency cover"
                className={controlCls}
              />
            </label>
          )}
        </div>

        {/* ══ Section 2: Agency Details ══ */}
        <h2 className="mt-7 mb-3 text-base font-semibold text-[#374151]">2.) Agency Details</h2>
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 rounded-xl border border-solid border-[#e5e7eb] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] sm:grid-cols-2 xl:grid-cols-4 2xl:gap-x-10 2xl:p-7">

          {/* Job title */}
          <label className={labelCls}>
            Job Title of Required Agency Postholder <span className="text-[#e53e3e]">*</span>
            <FieldHint text={tip('jobTitle')} />
            <input
              type="text"
              value={jobTitle}
              onChange={e => setJobTitle(e.target.value)}
              placeholder="e.g. Senior Nurse"
              maxLength={200}
              readOnly={!!selectedEst}
              className={`${controlCls} ${
                selectedEst
                  ? 'cursor-not-allowed bg-gray-100 text-gray-500'
                  : ''
              }`}
            />
          </label>

          {/* Candidate name */}
          <label className={labelCls}>
            Existing Candidate Name
            <FieldHint text={tip('candidateName')} />
            <input
              type="text"
              value={candidateName}
              onChange={e => setCandidateName(e.target.value)}
              placeholder="Full name of candidate"
              maxLength={200}
              className={controlCls}
            />
          </label>

          {/* Weekly hours */}
          <label className={labelCls}>
            Hours per Week <span className="text-[#e53e3e]">*</span>
            <FieldHint text={tip('hoursPerWeek')} />
            <input
              type="text"
              value={weeklyHours}
              onChange={e => setWeeklyHours(e.target.value)}
              placeholder="e.g. 36.0"
              maxLength={10}
              className={controlCls}
            />
          </label>

          {/* Staff Quantity */}
          <label className={labelCls}>
            Staff Quantity <span className="text-[#e53e3e]">*</span>
            <FieldHint text={tip('jobCount')} />
            <input
              type="number"
              value={jobCount}
              onChange={e => setStaffQuantity(e.target.value)}
              placeholder="e.g. 1"
              min="1"
              max="500"
              step="1"
              className={controlCls}
            />
          </label>

{/* Agency name */}
<div>
  <label htmlFor="agency-input" className={labelCls}>
    Agency Name <span className="text-[#e53e3e]">*</span>
    <FieldHint text={tip('agencyName')} />
  </label>
  <Combobox
    id="agency-input"
    items={
      (() => {
        const q = agencyInput.trim().toLowerCase();
        const base: ComboItem[] = [{ id: 1, primary: 'Reed' }];
        return !q ? base : base.filter(a => a.primary.toLowerCase().includes(q));
      })()
    }
    value={agencyInput}
    selectedId={agencySelectedId}
    open={agencyOpen}
    containerRef={agencyRef}
    onChange={v => { setAgencyInput(v); setAgencySelectedId(null); setAgencyOpen(true); setError(''); }}
    onSelect={item => { setAgencyInput(item.primary); setAgencySelectedId(item.id); setAgencyOpen(false); }}
    onFocus={() => setAgencyOpen(true)}
    placeholder="Select Reed or type agency name…"
    noMatchMessage="No matching agency — type to enter a custom name"
  />
</div>


        

{/* Agency required from */}
<label className={labelCls}>
  From Date<span className="text-[#e53e3e]">*</span>
  <FieldHint text={tip('fromDate')} />

  <input
    type="date"
    value={startDate}
    min="2000-01-01"
    onChange={e => {
      const newStartDate = e.target.value;

      setStartDate(newStartDate);
      setDateError('');
      setError('');

      // Clear To Date if it is not greater than From Date
      if (endDate && newStartDate && endDate <= newStartDate) {
        setEndDate('');
      }
    }}
    className={controlCls}
    required
  />
</label>

{/* Agency required to */}
<label className={labelCls}>
  To Date<span className="text-[#e53e3e]">*</span>
  <FieldHint text={tip('toDate')} />

  <input
    type="date"
    value={endDate}
    min={
      startDate
        ? (startDate > '2000-01-01' ? startDate : '2000-01-02')
        : '2000-01-02'
    }
    onChange={e => {
      const newEndDate = e.target.value;

      setEndDate(newEndDate);
      setDateError('');
      setError('');
    }}
    className={controlCls}
    required
    aria-invalid={!!dateError}
    aria-describedby={dateError ? 'date-validation-error' : undefined}
  />

  {dateError && (
    <p
      id="date-validation-error"
      className="mt-1 text-sm text-[#e53e3e]"
      role="alert"
    >
      {dateError}
    </p>
  )}
</label>



          {/* Authorised by — spans 2 cols */}
          <label className="sm:col-span-2 block text-sm font-medium text-[#374151]">
            Authorised by Head of School / Service <span className="text-[#e53e3e]">*</span>
            <FieldHint text={tip('authorisedBy')} />
            <input
              type="text"
              value={authorisedBy}
              onChange={e => setAuthorisedBy(e.target.value)}
              placeholder="Full name of authorising head"
              maxLength={200}
              className={controlCls}
            />
          </label>
        </div>

        {/* ══ Section 3: Justification ══ */}
        <h2 className="mt-7 mb-3 text-base font-semibold text-[#374151]">3.) Comments</h2>
        <div className="flex flex-col gap-5 rounded-xl border border-solid border-[#e5e7eb] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] 2xl:p-7">
          {/* <label className="block text-sm font-medium text-[#374151]">
            Business Justification <span className="text-[#e53e3e]">*</span>
            <textarea
              value={justification}
              onChange={e => setJustification(e.target.value)}
              placeholder="Explain the staffing need, why it is required and the impact if it is not filled."
              rows={4}
              className="mt-1.5 w-full min-w-0 rounded-lg border border-solid border-[#d1d5db] bg-white px-3 py-2.5 text-sm text-[#374151] transition-colors focus-visible:border-[#402060] focus-visible:outline-2 focus-visible:outline-[#402060]"
            />
          </label> */}
          <label className="block text-sm font-medium text-[#374151]">
            Comments
            <FieldHint text={tip('comments')} />
            <textarea
              value={comments}
              onChange={e => setComments(e.target.value)}
              placeholder="Any additional comments or context for this request."
              rows={3}
              className="mt-1.5 w-full min-w-0 rounded-lg border border-solid border-[#d1d5db] bg-white px-3 py-2.5 text-sm text-[#374151] transition-colors focus-visible:border-[#402060] focus-visible:outline-2 focus-visible:outline-[#402060]"
            />
          </label>
        </div>

        {/* ══ Section 4: Business Justification Document (out-of-budget resubmission only) ══ */}
        {isOutOfBudgetResubmit && (
          <>
            <h2 className="mt-7 mb-3 text-base font-semibold text-[#374151]">4.) Business Justification Document</h2>
            <div className="rounded-xl border border-solid border-[#fde68a] bg-[#fffbeb] p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
              <p className="mt-0 mb-4 text-sm text-[#78350f]">
                Your request was returned because a business justification is required. Please attach the approved Business Justification document before resubmitting.
              </p>
              <label className="block text-sm font-medium text-[#374151]">
                Attach Business Justification <span className="text-[#e53e3e]">*</span>
                <FieldHint text={tip('attachment')} />
              </label>
              <div className="mt-2">
                {attachmentFile ? (
                  <div className="flex items-center gap-3 rounded-lg border border-solid border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3">
                    <svg className="size-5 shrink-0 text-[#16a34a]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m5 12 5 5L20 7"/></svg>
                    <div className="min-w-0 flex-1">
                      <p className="m-0 truncate text-sm font-medium text-[#166534]">{attachmentFile.name}</p>
                      <p className="m-0 text-xs text-[#6b7280]">{(attachmentFile.size / 1024).toFixed(1)} KB</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setAttachmentFile(null); setAttachmentError(''); }}
                      className="shrink-0 rounded-md p-1 text-[#6b7280] hover:bg-[#dcfce7] hover:text-[#166534] focus-visible:outline-2 focus-visible:outline-[#402060]"
                      aria-label="Remove file"
                    >
                      <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-[#fcd34d] bg-white px-6 py-8 text-center transition-colors hover:border-[#f59e0b] hover:bg-[#fffbeb]">
                    <svg className="size-8 text-[#d97706]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    <span className="text-sm font-medium text-[#92400e]">Click to upload or drag and drop</span>
                    <span className="text-xs text-[#6b7280]">PDF, Word, Excel, image — up to 10 MB</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.txt"
                      className="sr-only"
                      onChange={e => {
                        const f = e.target.files?.[0] ?? null;
                        setAttachmentFile(f);
                        setAttachmentError('');
                      }}
                    />
                  </label>
                )}
                {attachmentError && (
                  <p className="mt-2 text-sm text-[#e53e3e]" role="alert">{attachmentError}</p>
                )}
              </div>
            </div>
          </>
        )}

        {/* ── Error message ── */}
        {error && (
          <div className="mt-5 rounded-xl border border-solid border-[#fca5a5] bg-[#fef2f2] px-4 py-3 text-sm text-[#b91c1c]" role="alert">
            {error}
          </div>
        )}

        {/* ── Actions ── */}
        <div className="mt-auto flex flex-wrap justify-end gap-3 pt-8 pb-4 2xl:pb-10">
          <button
            type="button"
            onClick={() => navigate('/temporary-staffing/requests')}
            className="min-h-[46px] min-w-[120px] rounded-lg border border-solid border-[#69468f] bg-white px-5 py-2.5 text-sm font-medium text-[#402060] transition-colors hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !canCreateRequests}
            className="min-h-[46px] min-w-[120px] rounded-lg bg-[#402060] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#35134f] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]"
          >
            {loading ? 'Submitting…' : 'Submit Request'}
          </button>
        </div>
      </form>
    </section>
  );
};

export default NewStaffingRequest;
