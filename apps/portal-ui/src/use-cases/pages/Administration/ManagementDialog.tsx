import React, { useEffect, useId, useRef, useState } from 'react';
import type { FieldOption, ManagementDefinition, ManagementRecord } from './managementData';

export interface ManagementAction { mode: 'add' | 'edit' | 'delete'; record?: ManagementRecord; }
interface Props {
  definition: ManagementDefinition;
  action: ManagementAction;
  onClose: () => void;
  /** Saves the change. When given, the pop-up stays open until it succeeds and shows any error. */
  onSubmit?: (action: ManagementAction, values: ManagementRecord) => Promise<void>;
}
const optionValue = (option: FieldOption) => typeof option === 'string' ? option : option.value;
const optionLabel = (option: FieldOption) => typeof option === 'string' ? option : option.label;
const control = 'mt-2 min-h-11 w-full min-w-0 rounded border border-solid border-[#d8ddec] bg-white px-3 py-2 text-sm text-[#374151] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]';

const ManagementDialog: React.FC<Props> = ({ definition, action, onClose, onSubmit }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [values, setValues] = useState<ManagementRecord>(action.record ?? { id: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const deleting = action.mode === 'delete';
  const title = `${deleting ? 'Delete' : action.mode === 'edit' ? 'Edit' : 'Add'} ${definition.entity}`;
  const setValue = (key: string, value: string | string[] | boolean) => setValues(previous => ({ ...previous, [key]: value }));

  const fields = definition.fields.filter(field => !field.showOn || (field.showOn === 'edit') === (action.mode === 'edit'));

  const submit = async () => {
    if (!onSubmit) { onClose(); return; }
    setSaving(true);
    setError(null);
    try {
      await onSubmit(action, values);
      onClose();
    } catch (caught) {
      setError(caught instanceof Error && caught.message ? caught.message : 'Unable to save the change. Please try again.');
      setSaving(false);
    }
  };

  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    element?.showModal();
    return () => { element?.close(); previousFocus?.focus({ preventScroll: true }); };
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby={headingId} onCancel={onClose} className={`management-dialog m-auto max-h-[calc(100svh_-_2rem)] w-[calc(100vw_-_2rem)] overflow-y-auto rounded border-0 bg-white p-0 text-[#111] shadow-2xl backdrop:bg-black/45 ${deleting ? 'max-w-[460px]' : 'max-w-[640px]'}`}>
      <header className="flex min-h-12 items-center justify-between gap-4 bg-[#402060] px-4 py-2 text-white">
        <h2 id={headingId} className="m-0 text-base font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label={`Close ${title}`} className="flex size-8 items-center justify-center rounded border-0 bg-transparent text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"><svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      </header>
      {/* With onSubmit the change is saved through the API; without it the pop-up is a preview and only closes. */}
      <form noValidate onSubmit={event => { event.preventDefault(); void submit(); }} className="p-4 sm:p-6">
        {deleting ? (
          <p className="mt-0 mb-6 break-words text-sm leading-relaxed">{definition.deleteMessage ? definition.deleteMessage.replace('{name}', String(action.record?.name ?? '')) : <>Are you sure you want to delete <strong>{String(action.record?.name ?? `this ${definition.entity.toLowerCase()}`)}</strong>?</>}</p>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
            {fields.map(field => {
              const fieldId = `${headingId}-${field.key}`;
              if (field.type === 'checkbox') {
                return <label key={field.key} htmlFor={fieldId} className="flex min-h-11 cursor-pointer items-center gap-3 rounded border border-solid border-[#d8ddec] px-3 py-3 text-sm font-medium sm:col-span-2">
                  <input id={fieldId} name={field.key} type="checkbox" checked={values[field.key] === true} onChange={event => setValue(field.key, event.target.checked)} className="m-0 size-4 shrink-0 accent-[#402060] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060]" />
                  {field.label}
                </label>;
              }
              if (field.type === 'multi-select') {
                const selected = Array.isArray(values[field.key]) ? values[field.key] as string[] : [];
                return <fieldset key={field.key} className="m-0 min-w-0 rounded border border-solid border-[#d8ddec] p-3 sm:col-span-2">
                  <legend className="px-1 text-sm font-medium">{field.label}</legend>
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">{field.options?.map(option => { const value = optionValue(option); return <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded px-2 text-sm hover:bg-[#f3edf8]"><input type="checkbox" name={field.key} value={value} checked={selected.includes(value)} disabled={field.readOnly} onChange={event => setValue(field.key, event.target.checked ? [...selected, value] : selected.filter(item => item !== value))} className="m-0 size-4 shrink-0 accent-[#402060]"/>{optionLabel(option)}</label>; })}</div>
                  <p className="mb-0 mt-2 text-xs text-[#606060]">Select one or more roles.</p>
                </fieldset>;
              }
              return <label key={field.key} htmlFor={fieldId} className={`min-w-0 text-sm font-medium ${field.type === 'textarea' ? 'sm:col-span-2' : ''}`}>
                {field.label}
                {field.type === 'select' ? <select id={fieldId} name={field.key} value={String(values[field.key] ?? '')} disabled={field.readOnly} onChange={event => setValue(field.key, event.target.value)} className={control}><option value="">Select option</option>{field.options?.map(option => <option key={optionValue(option)} value={optionValue(option)}>{optionLabel(option)}</option>)}</select>
                  : field.type === 'textarea' ? <textarea id={fieldId} name={field.key} rows={3} value={String(values[field.key] ?? '')} onChange={event => setValue(field.key, event.target.value)} className={`${control} resize-y`} />
                  : <input id={fieldId} name={field.key} type={field.type ?? 'text'} placeholder={field.placeholder} value={String(values[field.key] ?? '')} readOnly={field.readOnly} aria-readonly={field.readOnly || undefined} onChange={event => setValue(field.key, event.target.value)} className={field.readOnly ? `${control} bg-[#f0f0f5] text-[#606060]` : control} />}
              </label>;
            })}
          </div>
        )}
        {error && <p role="alert" className="mb-0 mt-5 rounded border border-solid border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <footer className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="submit" disabled={saving} className={`min-h-11 min-w-20 rounded border-0 px-4 py-2 text-sm font-medium text-white disabled:cursor-default disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402060] ${deleting ? 'bg-red-600 hover:bg-red-700' : 'bg-[#402060] hover:bg-[#35134f]'}`}>{saving ? 'Saving...' : deleting ? (definition.deleteLabel ?? 'Delete') : action.mode === 'edit' ? 'Update' : 'Save'}</button>
          <button type="button" onClick={onClose} disabled={saving} className="min-h-11 rounded disabled:opacity-60 border border-solid border-[#69468f] bg-white px-4 py-2 text-sm font-medium text-[#402060] hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-[#402060]">Cancel</button>
        </footer>
      </form>
    </dialog>
  );
};

export default ManagementDialog;
