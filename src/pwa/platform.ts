/**
 * Which install path this browser actually supports.
 *
 * Finer-grained than a boolean because the instructions differ completely per
 * platform, and because two of the cases cannot install *at all* until the user
 * moves to a different browser first. Providers reach this panel by typing the
 * URL or following a link from a message, so the in-app-browser case is less
 * dominant here than in `clients/` — but a provider who opens the panel link
 * from a Telegram message still lands in a browser that cannot install, and
 * without the guide there is nothing on screen explaining why.
 *
 * UA sniffing, deliberately. There is no feature test for "does this browser
 * expose an add-to-home-screen affordance" — `beforeinstallprompt` answers it
 * for Chromium only, and iOS never fires anything at all.
 */
export type Platform =
  | 'ios-safari'
  | 'ios-other'
  | 'android-chrome'
  | 'android-other'
  | 'desktop'
  | 'unknown';

/** Browsers embedded in another app. None of them can add to the home screen. */
const IN_APP =
  /fban|fbav|fb_iab|instagram|telegram|line\/|micromessenger|twitter|snapchat|pinterest|whatsapp/i;

/** iOS browsers that are not Safari. All are WKWebView and have no A2HS entry. */
const IOS_ALT_BROWSER = /crios|fxios|edgios|opt\//i;

export function detectPlatform(userAgent: string): Platform {
  const ua = userAgent.toLowerCase();
  const inApp = IN_APP.test(ua);

  if (/iphone|ipad|ipod/.test(ua)) {
    if (inApp || IOS_ALT_BROWSER.test(ua)) return 'ios-other';
    return /safari/.test(ua) ? 'ios-safari' : 'ios-other';
  }

  if (/android/.test(ua)) {
    if (inApp) return 'android-other';
    // Chrome, Edge, Samsung Internet and Opera all expose an install entry and
    // all fire beforeinstallprompt, so they share one branch.
    return /chrome|crios|edg|samsungbrowser|opr/.test(ua)
      ? 'android-chrome'
      : 'android-other';
  }

  if (/windows|macintosh|linux|cros/.test(ua) && !inApp) return 'desktop';
  return 'unknown';
}

/**
 * Whether to *interrupt* someone with an install offer.
 *
 * Mobile only, and only where installing works without switching browsers
 * first. The `ios-other` / `android-other` cases still get full instructions,
 * but only when the user opens the guide themselves — an unprompted banner
 * saying "go and switch browsers" is an interruption that solves a problem the
 * user did not say they had.
 */
export function canPromptInstall(platform: Platform): boolean {
  return platform === 'ios-safari' || platform === 'android-chrome';
}

/** Whether the guide has anything actionable to show at all. */
export function canEverInstall(platform: Platform): boolean {
  return platform !== 'unknown';
}

/** Already launched from the home screen — nothing left to install. */
export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS-only, and not in the DOM lib.
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
