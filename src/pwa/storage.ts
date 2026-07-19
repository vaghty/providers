/**
 * Persistence for the PWA prompts.
 *
 * Every access is wrapped: Safari private mode throws on `localStorage` access
 * rather than returning null, and iOS evicts origin storage after about a week
 * of not opening the site. Losing this state is harmless — the worst case is
 * being asked to install once more than intended — so nothing here may throw
 * into the app.
 *
 * Keys carry the `vaghty.p.` prefix for the reason documented in
 * `auth/tokenStore.ts`: in dev this app and `clients/` share `localhost` and
 * would otherwise overwrite each other's state.
 */

import { EMPTY_NAG_STATE, type UpdateNagState } from '@/pwa/updatePolicy';

const UPDATE_NAG_KEY = 'vaghty.p.pwa.updateNag';
const INSTALL_DISMISSED_KEY = 'vaghty.p.pwa.installDismissedAt';
const SESSIONS_KEY = 'vaghty.p.pwa.sessions';
/** Session-scoped, so the visit counter increments once per browser session. */
const SESSION_MARK_KEY = 'vaghty.p.pwa.sessionMark';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Quota exceeded or storage denied. Prompt state is not worth surfacing.
  }
}

export function readNagState(): UpdateNagState {
  const raw = read(UPDATE_NAG_KEY);
  if (!raw) return EMPTY_NAG_STATE;
  try {
    const parsed = JSON.parse(raw) as Partial<UpdateNagState>;
    return {
      dismissals: typeof parsed.dismissals === 'number' ? parsed.dismissals : 0,
      firstOfferedAt:
        typeof parsed.firstOfferedAt === 'number' ? parsed.firstOfferedAt : null,
    };
  } catch {
    return EMPTY_NAG_STATE;
  }
}

export function writeNagState(state: UpdateNagState): void {
  write(UPDATE_NAG_KEY, JSON.stringify(state));
}

export function readInstallDismissedAt(): number | null {
  const raw = read(INSTALL_DISMISSED_KEY);
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function writeInstallDismissedAt(at: number): void {
  write(INSTALL_DISMISSED_KEY, String(at));
}

/**
 * Number of distinct visits, incrementing at most once per browser session.
 * `sessionStorage` is the session boundary; a reload keeps the same mark.
 */
export function countSession(): number {
  const current = Number(read(SESSIONS_KEY)) || 0;
  let alreadyCounted = false;
  try {
    alreadyCounted = sessionStorage.getItem(SESSION_MARK_KEY) === '1';
    if (!alreadyCounted) sessionStorage.setItem(SESSION_MARK_KEY, '1');
  } catch {
    // No sessionStorage: treat every load as the same session rather than
    // inflating the count on every reload.
    return current;
  }
  if (alreadyCounted) return current;
  const next = current + 1;
  write(SESSIONS_KEY, String(next));
  return next;
}
