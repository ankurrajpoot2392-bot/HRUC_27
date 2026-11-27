import { afterEach, beforeEach, expect, it, vi } from 'vitest';

let saved: string | null;
let systemDark: boolean;
let systemChanged: () => void;
let storageChanged: (event: { key: string | null }) => void;
let root: { dataset: Record<string, string>; style: Record<string, string> };

beforeEach(() => {
  vi.resetModules();
  saved = null;
  systemDark = false;
  root = { dataset: {}, style: {} };
  vi.stubGlobal('document', { documentElement: root });
  vi.stubGlobal('window', {
    localStorage: {
      getItem: () => saved,
      setItem: (_key: string, value: string) => { saved = value; },
    },
    matchMedia: () => ({
      get matches() { return systemDark; },
      addEventListener: (_event: string, callback: () => void) => { systemChanged = callback; },
    }),
    addEventListener: (_event: string, callback: typeof storageChanged) => { storageChanged = callback; },
  });
});

afterEach(() => { vi.unstubAllGlobals(); });

it('defaults to the system theme and tracks system changes', async () => {
  systemDark = true;
  const theme = await import('../../src/shared/theme/themeStore');
  theme.initializeTheme();
  expect(theme.getThemePreference()).toBe('system');
  expect(root.dataset.theme).toBe('dark');
  expect(theme.getResolvedTheme()).toBe('dark');
  const listener = vi.fn();
  theme.subscribeTheme(listener);
  systemDark = false;
  systemChanged();
  expect(root.dataset.theme).toBe('light');
  expect(theme.getResolvedTheme()).toBe('light');
  expect(listener).toHaveBeenCalledOnce();
  expect(root.style.colorScheme).toBe('light');
});

it('restores an explicit preference and ignores system changes', async () => {
  saved = 'light';
  systemDark = true;
  const theme = await import('../../src/shared/theme/themeStore');
  theme.initializeTheme();
  expect(root.dataset.theme).toBe('light');
  theme.setThemePreference('dark');
  expect(saved).toBe('dark');
  systemDark = false;
  systemChanged();
  expect(root.dataset.theme).toBe('dark');
  theme.setThemePreference('system');
  expect(root.dataset.theme).toBe('light');
});

it('falls back to system for invalid stored values', async () => {
  saved = 'invalid';
  const theme = await import('../../src/shared/theme/themeStore');
  theme.initializeTheme();
  expect(theme.getThemePreference()).toBe('system');
});

it('still switches themes when storage is unavailable', async () => {
  window.localStorage.getItem = () => { throw new Error('Storage blocked'); };
  window.localStorage.setItem = () => { throw new Error('Storage blocked'); };
  const theme = await import('../../src/shared/theme/themeStore');
  theme.initializeTheme();
  theme.setThemePreference('dark');
  expect(root.dataset.theme).toBe('dark');
});

it('synchronizes another tab and stops notifying unsubscribed listeners', async () => {
  const theme = await import('../../src/shared/theme/themeStore');
  theme.initializeTheme();
  const listener = vi.fn();
  const unsubscribe = theme.subscribeTheme(listener);
  saved = 'dark';
  storageChanged({ key: theme.THEME_STORAGE_KEY });
  expect(root.dataset.theme).toBe('dark');
  expect(listener).toHaveBeenCalledOnce();
  unsubscribe();
  theme.setThemePreference('light');
  expect(listener).toHaveBeenCalledOnce();
});
