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

import { canPromptInstall, type Platform } from '@/pwa/platform';

export interface InstallContext {
  /** Current route path. */
  path: string;
  /** How many separate visits this browser has made, including the current one. */
  sessionCount: number;
  /** Epoch ms of the last dismissal, or null. */
  dismissedAt: number | null;
  /** Already running as an installed app. */
  standalone: boolean;
  /** Which install path this browser supports. */
  platform: Platform;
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
  // Mobile, and only where installing works without switching browsers first.
  // An in-app browser still gets full instructions, but only if the provider
  // opens the guide from Settings — see the note in platform.ts.
  if (!canPromptInstall(context.platform)) return false;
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
