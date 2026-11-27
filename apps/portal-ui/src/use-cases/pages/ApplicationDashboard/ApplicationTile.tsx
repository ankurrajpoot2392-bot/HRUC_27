import React from 'react';

interface ApplicationTileProps {
  name: string;
  description: string;
  enabled: boolean;
  count?: number;
  onOpen?: () => void;
}

// Presentation only. The dashboard owns application data and navigation.
const ApplicationTile: React.FC<ApplicationTileProps> = ({ name, description, enabled, count, onOpen }) => (
  <button
    type="button"
    disabled={!enabled}
    onClick={onOpen}
    // title={description}
    className={`flex min-h-[170px] w-full flex-col rounded-lg border border-solid border-[#e9e9ed] p-4 text-left 2xl:p-6 shadow-[0_4px_24px_#24243a04] transition-shadow focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-purple 2xl:px-[30px] ${enabled ? 'bg-white hover:shadow-md' : 'cursor-not-allowed bg-[#f5f6fa]'}`}
  >
    <span className="flex w-full items-start justify-between gap-2">
      <span className="min-w-0">
        <span className={`block min-h-10 text-sm font-medium leading-5 2xl:min-h-12 2xl:text-base 2xl:leading-6 ${enabled ? 'text-[#666]' : 'text-[#b5b5b5]'}`}>{name}</span>
        <span className={`mt-2 block text-[26px] 2xl:mt-4 2xl:text-[28px] font-bold leading-none tracking-wide ${enabled ? 'text-[#252627]' : 'text-[#b0b0b0]'}`}>
          {count !== undefined ? count : '—'}
          {count !== undefined && (
            <span className="ml-2 text-sm font-normal text-[#888]">requests</span>
          )}
        </span>
      </span>
      <span className={`flex size-11 2xl:size-[60px] shrink-0 items-center justify-center rounded-2xl 2xl:rounded-[23px] ${enabled ? 'bg-[#e5e2ff] text-[#8d80ff]' : 'bg-[#e7e8ec] text-[#b6b6b6]'}`}>
        <svg className="size-6 2xl:size-8" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><circle cx="12" cy="10" r="5"/><path d="M2 27v-2a10 10 0 0 1 20 0v2H2Z"/><circle cx="23" cy="13" r="4" opacity=".7"/><path d="M24 27v-2a12 12 0 0 0-3-8 8 8 0 0 1 11 8v2h-8Z" opacity=".7"/></svg>
      </span>
    </span>
    <span className="mt-auto flex items-center gap-2 pt-5 text-xs leading-5 2xl:gap-3 2xl:pt-7 2xl:text-base">
      {/* <svg className="h-4 w-5 2xl:h-5 2xl:w-7 shrink-0 text-[#00b69b]" viewBox="0 0 28 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m2 16 9-7 6 4 9-9M20 4h6v6"/></svg>
      <span className={enabled ? 'text-[#666]' : 'text-[#b0b0b0]'}>{enabled ? 'Trend data not available' : 'Not available yet'}</span> */}
    </span>
  </button>
);

export default ApplicationTile;
