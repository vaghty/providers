/**
 * Whether to offer "add to home screen", and on which platform path.
 *
 * Installing genuinely helps here — the dashboard is opened many times a day
 * from a shop counter, and an installed shell loads instantly and without
 * browser chrome eating vertical space. But the ask still has to wait its turn:
 * a provider who has not finished setting up their profile is being asked for
 * things by `SetupBanner` already, and stacking a second banner on top of that
 * is how both get ignored.
 *
 * Pure and side-effect free so `installPolicy.test.ts` can pin the rules down.
 */

export type InstallPlatform = 'android' | 'ios' | 'none';

export interface InstallContext {
  /** Current route path. */
  path: string;
  /** How many separate visits this browser has made, including the current one. */
  sessionCount: number;
  /** Epoch ms of the last dismissal, or null. */
  dismissedAt: number | null;
  /** Already running as an installed app. */
  standalone: boolean;
  /** Whether an install is technically possible here. */
  platform: InstallPlatform;
  /** Provider has finished onboarding — `SetupBanner` is gone. */
  profileComplete: boolean;
}

/** Long enough that a declined prompt does not feel like nagging. */
export const DISMISS_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;

/** Home only. Every other route is somewhere the provider went to do a task. */
const ALLOWED_PATHS = new Set(['/']);

export function shouldOfferInstall(
  context: InstallContext,
  now: number,
): boolean {
  if (context.standalone) return false;
  if (context.platform === 'none') return false;
  if (!ALLOWED_PATHS.has(context.path)) return false;
  // Never alongside SetupBanner — two competing banners read as noise and the
  // setup one is the one that actually needs acting on.
  if (!context.profileComplete) return false;

  if (
    context.dismissedAt !== null &&
    now - context.dismissedAt < DISMISS_COOLDOWN_MS
  ) {
    return false;
  }

  // Never on a first visit: someone still deciding whether they trust the
  // product does not want an install prompt.
  return context.sessionCount >= 2;
}

/**
 * Which install affordance, if any, this browser supports.
 *
 * `promptAvailable` reflects whether a `beforeinstallprompt` event was captured.
 * iOS never fires it and offers no API at all, so it gets manual instructions —
 * detected by UA because there is genuinely nothing else to test for. In-app
 * browsers are excluded: they cannot add to the home screen, so instructions
 * there would be a dead end.
 */
export function detectPlatform(
  userAgent: string,
  promptAvailable: boolean,
): InstallPlatform {
  if (promptAvailable) return 'android';

  const isIos = /iphone|ipad|ipod/i.test(userAgent);
  if (!isIos) return 'none';

  const isInAppBrowser =
    /fban|fbav|instagram|telegram|line\/|micromessenger/i.test(userAgent);
  if (isInAppBrowser) return 'none';

  // Safari only: other iOS browsers render in WKWebView and have no A2HS entry.
  const isSafari =
    /safari/i.test(userAgent) && !/crios|fxios|edgios/i.test(userAgent);
  return isSafari ? 'ios' : 'none';
}
