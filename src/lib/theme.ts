import { useSyncExternalStore } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

/** Must stay in sync with the boot script in index.html.
 *  Namespaced `vaghty.p.*` — in local dev this app and the clients app are
 *  both `localhost`, so an unprefixed key would have them overwriting each
 *  other's session. See providers/docs/roadmap.md §2.2. */
export const THEME_STORAGE_KEY = 'vaghty.p.theme';

/** Browser-chrome color per theme; mirrors --color-bg in theme.css. */
const THEME_COLOR: Record<ResolvedTheme, string> = {
  light: '#f6f8fc',
  dark: '#0a0d14',
};

const DARK_QUERY = '(prefers-color-scheme: dark)';

function isMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

function readStoredMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isMode(stored) ? stored : 'system';
  } catch {
    // Private mode / storage disabled — fall back to following the OS.
    return 'system';
  }
}

/** Null where `matchMedia` is unavailable (jsdom, very old browsers). */
const darkMedia =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(DARK_QUERY)
    : null;

export function systemTheme(): ResolvedTheme {
  return darkMedia?.matches ? 'dark' : 'light';
}

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  return mode === 'system' ? systemTheme() : mode;
}

/** Writes the theme to <html> and keeps the browser chrome in step. */
export function applyTheme(theme: ResolvedTheme): void {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', THEME_COLOR[theme]);
}

let mode: ThemeMode = readStoredMode();
let resolved: ResolvedTheme = resolveTheme(mode);
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Follow the OS while the user hasn't expressed a preference of their own.
darkMedia?.addEventListener('change', () => {
  if (mode !== 'system') return;
  resolved = systemTheme();
  applyTheme(resolved);
  emit();
});

export function setMode(next: ThemeMode): void {
  mode = next;
  resolved = resolveTheme(next);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Persistence is a nicety; the in-memory theme still applies.
  }
  applyTheme(resolved);
  emit();
}

/** Flip to the opposite of what is on screen, recording it as an explicit choice. */
export function toggleTheme(): void {
  setMode(resolved === 'dark' ? 'light' : 'dark');
}

function getMode(): ThemeMode {
  return mode;
}

function getResolved(): ResolvedTheme {
  return resolved;
}

export function useTheme(): { mode: ThemeMode; theme: ResolvedTheme } {
  const currentMode = useSyncExternalStore(subscribe, getMode, getMode);
  const currentTheme = useSyncExternalStore(subscribe, getResolved, getResolved);
  return { mode: currentMode, theme: currentTheme };
}
