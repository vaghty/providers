/**
 * Whether this provider has already been walked through setup.
 *
 * The first-run redirect used to key off `profileComplete` alone, which made
 * onboarding inescapable: every route bounced back to the wizard, and the
 * wizard had no way out, so a provider who wanted to look around first was
 * simply stuck. This flag separates "has been offered setup" from "has
 * finished setup" — the redirect fires once, and after that an incomplete
 * profile is surfaced as a dismissible banner instead of a wall.
 */
const KEY = 'vaghty.p.setupSeen';

export function hasSeenSetup(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    // Storage unavailable — treat as seen so a private-mode session can never
    // be trapped in a redirect loop it has no way to record its way out of.
    return true;
  }
}

export function markSetupSeen(): void {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    // Best effort; the in-session navigation still proceeds.
  }
}

export function clearSetupSeen(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
