import React, { useEffect, useRef, useState } from 'react';
import { formatRateRange, REED_JOB_GROUPS } from './reedRateCardData';
import type { RateUnit, ReedRateCard } from './reedRateCardData';

interface Props {
  record?: ReedRateCard;
  onSave: (record: ReedRateCard) => void;
  onCancel: () => void;
}

const control = 'min-h-[42px] w-full min-w-0 rounded border border-solid border-[#d8ddec] bg-white px-3 py-[9px] text-sm text-[#374151] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--request-focus,#402060)] aria-invalid:border-red-600 [[data-theme=dark]_&]:[color-scheme:dark]';
const field = 'flex min-w-0 flex-col gap-1.5 text-sm text-[#606060]';
const formGrid = 'grid grid-cols-1 gap-x-6 gap-y-[18px] sm:grid-cols-2 sm:gap-y-5';
const button = 'inline-flex min-h-11 items-center justify-center gap-3 rounded border border-solid px-[18px] py-[11px] text-sm font-medium leading-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--request-focus,#402060)] max-sm:flex-1';
const primaryButton = button + ' border-[#402060] bg-[#402060] text-white hover:bg-[#35134f]';
const secondaryButton = button + ' border-[#69468f] bg-white text-[#402060] hover:bg-[#f3edf8]';

type RateField = 'agencyMinimum' | 'agencyMaximum' | 'internalMinimum' | 'internalMaximum';

const ReedRateCardEditor: React.FC<Props> = ({ record, onSave, onCancel }) => {
  const heading = useRef<HTMLHeadingElement>(null);
  const [jobTitle, setJobTitle] = useState(record?.jobTitle ?? '');
  const [jobCategory, setJobCategory] = useState(record?.jobCategory ?? '');
  const [jobGroup, setJobGroup] = useState(record?.jobGroup ?? REED_JOB_GROUPS[0]);
  const [agencyUnit, setAgencyUnit] = useState<RateUnit>(record?.agencyUnit ?? 'hour');
  const [internalUnit, setInternalUnit] = useState<RateUnit>(record?.internalUnit ?? 'hour');
  const [rates, setRates] = useState<Record<RateField, string>>({
    agencyMinimum: record ? String(record.agencyMinimum) : '',
    agencyMaximum: record ? String(record.agencyMaximum) : '',
    internalMinimum: record ? String(record.internalMinimum) : '',
    internalMaximum: record ? String(record.internalMaximum) : '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const agencyInvalid = rates.agencyMinimum !== '' && rates.agencyMaximum !== '' && Number(rates.agencyMinimum) > Number(rates.agencyMaximum);
  const internalInvalid = rates.internalMinimum !== '' && rates.internalMaximum !== '' && Number(rates.internalMinimum) > Number(rates.internalMaximum);

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

  const preview = (minimum: string, maximum: string, unit: RateUnit) => {
    if (minimum.trim() === '' || maximum.trim() === '') return '—';
    const low = Number(minimum), high = Number(maximum);
    return Number.isFinite(low) && Number.isFinite(high) && low >= 0 && high >= low ? formatRateRange(low, high, unit) : '—';
  };

  const rateInput = (key: RateField, label: string, invalid = false, messageId?: string) => (
    <label className={field} htmlFor={`reed-${key}`}>
      <span>{label}</span>
      <input id={`reed-${key}`} name={key} type="number" inputMode="decimal" min="0" step="0.01" required className={control} value={rates[key]}
        aria-invalid={submitted && invalid ? true : undefined} aria-describedby={submitted && invalid ? messageId : undefined}
        onChange={event => setRates(previous => ({ ...previous, [key]: event.target.value }))} />
    </label>
  );

  return (
    <section className="overflow-hidden rounded bg-white" aria-labelledby="reed-editor-title">
      <header className="flex min-h-16 items-center justify-between gap-4 bg-[#402060] px-4 py-3 text-white sm:px-6">
        <h1 className="m-0 text-lg leading-normal font-semibold focus:outline-none" ref={heading} tabIndex={-1} id="reed-editor-title">{record ? 'Edit' : 'Add'} Reed Rate Card</h1>
        <button type="button" className="flex size-9 shrink-0 items-center justify-center rounded border-0 bg-transparent p-1.5 text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" aria-label="Close rate card form" onClick={onCancel}>
          <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </header>
      <form className="px-4 py-5 sm:p-6" onSubmit={event => {
        event.preventDefault();
        setSubmitted(true);
        if (!jobTitle.trim() || !jobCategory.trim()) {
          setError('Enter a Reed Job Title and Job Category display value.');
          document.getElementById(!jobTitle.trim() ? 'reed-title' : 'reed-category')?.focus();
          return;
        }
        if (agencyInvalid || internalInvalid) {
          setError('The maximum rate must be greater than or equal to the minimum rate.');
          document.getElementById(agencyInvalid ? 'reed-agencyMaximum' : 'reed-internalMaximum')?.focus();
          return;
        }
        onSave({ id: record?.id ?? crypto.randomUUID(), jobTitle: jobTitle.trim(), jobCategory: jobCategory.trim(), jobGroup,
          agencyMinimum: Number(rates.agencyMinimum), agencyMaximum: Number(rates.agencyMaximum), agencyUnit,
          internalMinimum: Number(rates.internalMinimum), internalMaximum: Number(rates.internalMaximum), internalUnit,
          isActive: record?.isActive ?? true });
      }}>
        <div className={formGrid}>
          <label className={field} htmlFor="reed-title"><span>Reed Job Title</span><input className={control} id="reed-title" name="jobTitle" required maxLength={200} placeholder="e.g. Lecturer" value={jobTitle} onChange={event => setJobTitle(event.target.value)} /></label>
          <label className={field} htmlFor="reed-category"><span>Job Category display value</span><input className={control} id="reed-category" name="jobCategory" required maxLength={250} placeholder="e.g. Lecturer — Academic" value={jobCategory} onChange={event => setJobCategory(event.target.value)} /></label>
          <label className={`${field} sm:col-span-2`} htmlFor="reed-group"><span>Reed Job Group</span><select className={control} id="reed-group" name="jobGroup" value={jobGroup} onChange={event => setJobGroup(event.target.value)}>{REED_JOB_GROUPS.map(group => <option key={group}>{group}</option>)}</select></label>
        </div>
        <div className={`${formGrid} mt-4 border-0 border-t border-solid border-[#d8ddec] pt-[18px]`}>
          {rateInput('agencyMinimum', 'Agency Rate Minimum (£)')}
          {rateInput('agencyMaximum', 'Agency Rate Maximum (£)', agencyInvalid, 'reed-agency-error')}
          {submitted && agencyInvalid && <p className="-mt-2.5 mb-0 text-[13px] text-[#b91c1c] sm:col-span-2" id="reed-agency-error">Agency maximum must be greater than or equal to agency minimum.</p>}
          <label className={`${field} sm:col-span-2`} htmlFor="reed-agency-unit"><span>Agency Rate Unit</span><select id="reed-agency-unit" name="agencyUnit" className={`${control} sm:w-[calc(50%_-_12px)]`} value={agencyUnit} onChange={event => setAgencyUnit(event.target.value as RateUnit)}><option value="hour">Per hour</option><option value="day">Per day</option></select></label>
          {rateInput('internalMinimum', 'Internal Benchmark Minimum (£)')}
          {rateInput('internalMaximum', 'Internal Benchmark Maximum (£)', internalInvalid, 'reed-internal-error')}
          {submitted && internalInvalid && <p className="-mt-2.5 mb-0 text-[13px] text-[#b91c1c] sm:col-span-2" id="reed-internal-error">Internal maximum must be greater than or equal to internal minimum.</p>}
          <label className={`${field} sm:col-span-2`} htmlFor="reed-internal-unit"><span>Internal Rate Unit</span><select id="reed-internal-unit" name="internalUnit" className={`${control} sm:w-[calc(50%_-_12px)]`} value={internalUnit} onChange={event => setInternalUnit(event.target.value as RateUnit)}><option value="hour">Per hour</option><option value="day">Per day</option></select></label>
        </div>
        <section className="mt-4 rounded border border-solid border-[#d8ddec] bg-[#f7f9fa] p-4" aria-labelledby="reed-preview-title">
          <h2 id="reed-preview-title" className="mt-0 mb-3 text-sm font-medium text-[#606060]">Request form preview</h2>
          <label className={field} htmlFor="reed-preview-category"><span>Job Category</span><select className={`${control} disabled:opacity-100`} id="reed-preview-category" value="preview" disabled><option value="preview">{jobCategory.trim() || 'Job category display value'}</option></select></label>
          <dl className="mt-3 mb-0 grid grid-cols-1 gap-[18px] sm:grid-cols-2 sm:gap-6">
            <div><dt className="mb-1 text-[#606060]">Agency rate</dt><dd className="m-0 wrap-anywhere tabular-nums">{preview(rates.agencyMinimum, rates.agencyMaximum, agencyUnit)}</dd></div>
            <div><dt className="mb-1 text-[#606060]">Internal benchmark</dt><dd className="m-0 wrap-anywhere tabular-nums">{preview(rates.internalMinimum, rates.internalMaximum, internalUnit)}</dd></div>
          </dl>
        </section>
        {error && <p className="mt-3 mb-0 text-[13px] text-[#b91c1c]" role="alert">{error}</p>}
        <footer className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" className={secondaryButton} onClick={onCancel}>Cancel</button>
          <button type="submit" className={primaryButton}>{record ? 'Update' : 'Save'} Rate Card</button>
        </footer>
      </form>
    </section>
  );
};

export default ReedRateCardEditor;
