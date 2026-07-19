import { describe, expect, it } from 'vitest';
import { canEverInstall, canPromptInstall, detectPlatform } from '@/pwa/platform';

const IOS_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
const DESKTOP_CHROME =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

describe('detectPlatform', () => {
  it('recognises iOS Safari, the only iOS browser that can install', () => {
    expect(detectPlatform(IOS_SAFARI)).toBe('ios-safari');
  });

  it('recognises Chromium browsers on Android', () => {
    expect(detectPlatform(ANDROID_CHROME)).toBe('android-chrome');
    expect(detectPlatform(`${ANDROID_CHROME} EdgA/124.0`)).toBe('android-chrome');
    expect(
      detectPlatform(
        'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36 SamsungBrowser/25.0',
      ),
    ).toBe('android-chrome');
  });

  it('flags iOS in-app browsers as needing Safari first', () => {
    // This is the case that matters most for this product: the whole
    // distribution model is an Instagram bio link, so a large share of traffic
    // lands here and can never install without switching browsers.
    for (const app of ['Instagram 300.0', 'FBAV/450.0', 'FBAN/FBIOS', 'Telegram-iOS']) {
      expect(detectPlatform(`${IOS_SAFARI} ${app}`)).toBe('ios-other');
    }
  });

  it('flags non-Safari iOS browsers as needing Safari first', () => {
    // Chrome and Firefox on iOS are WKWebView wrappers with no A2HS entry.
    expect(detectPlatform(`${IOS_SAFARI} CriOS/124.0`)).toBe('ios-other');
    expect(detectPlatform(`${IOS_SAFARI} FxiOS/125.0`)).toBe('ios-other');
    expect(detectPlatform(`${IOS_SAFARI} EdgiOS/124.0`)).toBe('ios-other');
  });

  it('flags Android in-app browsers as needing Chrome first', () => {
    expect(detectPlatform(`${ANDROID_CHROME} Instagram 300.0`)).toBe(
      'android-other',
    );
    expect(detectPlatform(`${ANDROID_CHROME} [FB_IAB/FB4A]`)).toBe(
      'android-other',
    );
  });

  it('recognises desktop', () => {
    expect(detectPlatform(DESKTOP_CHROME)).toBe('desktop');
    expect(
      detectPlatform(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36',
      ),
    ).toBe('desktop');
  });

  it('falls back to unknown rather than guessing', () => {
    expect(detectPlatform('some-bot/1.0')).toBe('unknown');
  });
});

describe('canPromptInstall', () => {
  it('only interrupts where installing works without switching browsers', () => {
    expect(canPromptInstall('ios-safari')).toBe(true);
    expect(canPromptInstall('android-chrome')).toBe(true);
  });

  it('never interrupts a browser that cannot install at all', () => {
    // These still get full instructions, but only if the user opens the guide
    // themselves. An unprompted "go switch browsers" banner solves a problem
    // the user did not say they had.
    expect(canPromptInstall('ios-other')).toBe(false);
    expect(canPromptInstall('android-other')).toBe(false);
  });

  it('does not interrupt on desktop — this is a mobile-first product', () => {
    expect(canPromptInstall('desktop')).toBe(false);
    expect(canPromptInstall('unknown')).toBe(false);
  });
});

describe('canEverInstall', () => {
  it('has something to say on every real platform', () => {
    for (const platform of [
      'ios-safari',
      'ios-other',
      'android-chrome',
      'android-other',
      'desktop',
    ] as const) {
      expect(canEverInstall(platform)).toBe(true);
    }
    expect(canEverInstall('unknown')).toBe(false);
  });
});
