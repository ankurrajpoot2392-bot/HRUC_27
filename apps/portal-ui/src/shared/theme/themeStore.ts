export type ThemePreference = 'light' | 'dark' | 'system';
export const THEME_STORAGE_KEY = 'hruc-ui-theme';

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function resolveTheme(preference: ThemePreference, systemDark: boolean): 'light' | 'dark' {
  return preference === 'system' ? (systemDark ? 'dark' : 'light') : preference;
}

let preference: ThemePreference = 'system';
let resolvedTheme: 'light' | 'dark' = 'light';
let initialized = false;
const listeners = new Set<() => void>();

function readPreference(): ThemePreference {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(saved) ? saved : 'system';
  } catch {
    return 'system';
  }
}

function applyTheme() {
  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const resolved = resolveTheme(preference, dark);
  resolvedTheme = resolved;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
}

function notify() {
  listeners.forEach(listener => listener());
}

export function initializeTheme() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  preference = readPreference();
  applyTheme();
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (preference === 'system') {
      applyTheme();
      notify();
    }
  });
  window.addEventListener('storage', event => {
    if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
    preference = readPreference();
    applyTheme();
    notify();
  });
}

export function setThemePreference(next: ThemePreference) {
  preference = next;
  try { window.localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* Theme still works if storage is blocked. */ }
  applyTheme();
  notify();
}

export const getThemePreference = () => preference;
export const getResolvedTheme = () => resolvedTheme;
export const getServerResolvedTheme = (): 'light' | 'dark' => 'light';
export const getServerThemePreference = (): ThemePreference => 'system';
export function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
