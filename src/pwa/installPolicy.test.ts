import { describe, expect, it } from 'vitest';
import {
  DISMISS_COOLDOWN_MS,
  shouldOfferInstall,
  type InstallContext,
} from '@/pwa/installPolicy';

const NOW = 1_800_000_000_000;

function context(overrides: Partial<InstallContext> = {}): InstallContext {
  return {
    path: '/',
    sessionCount: 3,
    dismissedAt: null,
    standalone: false,
    platform: 'android-chrome',
    profileComplete: true,
    ...overrides,
  };
}

describe('shouldOfferInstall', () => {
  it('offers to a returning provider on the home page', () => {
    expect(shouldOfferInstall(context(), NOW)).toBe(true);
  });

  it('never stacks with SetupBanner', () => {
    // An incomplete profile means SetupBanner is showing. Two competing banners
    // read as noise, and the setup one is the one that needs acting on.
    expect(shouldOfferInstall(context({ profileComplete: false }), NOW)).toBe(
      false,
    );
  });

  it('stays on the home page and out of task routes', () => {
    for (const path of [
      '/calendar',
      '/bookings',
      '/services',
      '/schedule',
      '/settings',
      '/onboarding',
    ]) {
      expect(shouldOfferInstall(context({ path }), NOW)).toBe(false);
    }
  });

  it('stays quiet on a first visit', () => {
    expect(shouldOfferInstall(context({ sessionCount: 1 }), NOW)).toBe(false);
  });

  it('respects a dismissal for 30 days, then asks again', () => {
    expect(shouldOfferInstall(context({ dismissedAt: NOW - 1000 }), NOW)).toBe(
      false,
    );
    expect(
      shouldOfferInstall(
        context({ dismissedAt: NOW - DISMISS_COOLDOWN_MS + 1000 }),
        NOW,
      ),
    ).toBe(false);
    expect(
      shouldOfferInstall(
        context({ dismissedAt: NOW - DISMISS_COOLDOWN_MS - 1000 }),
        NOW,
      ),
    ).toBe(true);
  });

  it('never asks inside an already-installed app', () => {
    expect(shouldOfferInstall(context({ standalone: true }), NOW)).toBe(false);
  });

  it('stays quiet where installing needs a different browser first', () => {
    // A provider who opened the panel link from a Telegram message. The guide
    // still explains the Safari/Chrome route if they open it from Settings.
    expect(shouldOfferInstall(context({ platform: 'ios-other' }), NOW)).toBe(
      false,
    );
    expect(
      shouldOfferInstall(context({ platform: 'android-other' }), NOW),
    ).toBe(false);
  });

  it('does not interrupt on desktop — the banner is a mobile affordance', () => {
    expect(shouldOfferInstall(context({ platform: 'desktop' }), NOW)).toBe(
      false,
    );
  });
});
