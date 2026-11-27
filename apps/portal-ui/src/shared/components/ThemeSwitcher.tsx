import React, { useSyncExternalStore } from 'react';
import { getResolvedTheme, getServerResolvedTheme, setThemePreference, subscribeTheme } from '../theme/themeStore';

const ThemeSwitcher: React.FC = () => {
  const theme = useSyncExternalStore(subscribeTheme, getResolvedTheme, getServerResolvedTheme);
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <button
      type="button"
      className="header-icon flex size-9 shrink-0 items-center justify-center rounded-xl border-0 bg-transparent text-[#8c72f8] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
      onClick={() => setThemePreference(nextTheme)}
    >
      <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {nextTheme === 'dark'
          ? <path d="M20.5 13a9 9 0 0 1-9.5-9.5A9 9 0 1 0 20.5 13Z"/>
          : <><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/></>}
      </svg>
    </button>
  );
};

export default ThemeSwitcher;
