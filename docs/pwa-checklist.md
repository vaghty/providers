# Providers — PWA manual QA checklist

The panel is installable with an offline shell. None of the below is unit-testable: jsdom has
no `ServiceWorkerContainer` and no `CacheStorage`, and mocking them deeply only asserts the
mock. The pure logic that *is* testable already is — `src/pwa/{denylist,manifest,installPolicy,
updatePolicy,purge}.test.ts` and `src/lib/useConnectivity.test.ts`.

Ordered so a failure short-circuits the rest. Rows 1–4 are desktop Chrome against
`yarn build && yarn preview`; later rows need real devices.

| # | Scenario | Steps | Expected | ✅/❌ |
|---|---|---|---|---|
| P1 | **Build output** | `yarn build`, inspect `dist/` | `sw.js`, `manifest.webmanifest`, `workbox-*.js` present; precache lists `index.html`, all `assets/*` (including every lazy route chunk), both `fonts/*.woff2`, all `icons/*` — and **no `.map` files** | ☐ |
| P2 | **Installability** | DevTools → Application → Manifest | No errors; icons render; "Installable" with no warnings. `noindex, nofollow` does not affect this | ☐ |
| P3 | **`/sw.js` is not the SPA shell** | `curl -I https://providers.vaghty.com/sw.js`, then a deliberate typo | First: `application/javascript` + `Cache-Control: no-store`. Second: **404, not `text/html`**. A `text/html` here silently disables all future updates | ☐ |
| P4 | **Nothing from the API touches disk** ⚠️ | Use the panel fully — home, calendar, bookings, a booking detail. Then Application → Cache Storage, and search the cache contents for a client's phone number | **Zero hits.** No cache should contain any API JSON. This is the invariant the whole caching design exists to protect | ☐ |
| P5 | **Offline shell** | DevTools offline → reload `/calendar` | Shell renders; offline bar «اتصال اینترنت برقرار نیست…» appears above `SetupBanner`; last-fetched agenda stays visible | ☐ |
| P6 | **Offline deep links** | Still offline, visit `/bookings`, `/bookings/<id>`, `/services`, `/schedule`, `/settings` | Each renders the shell — every dashboard route is a plausible bookmark or home-screen deep link | ☐ |
| P7 | **Polling pauses and catches up** | Sit on `/calendar` offline for a few minutes, then restore the network | No doomed requests fire while offline; on reconnect the agenda refetches within a tick, not after a full interval | ☐ |
| P8 | **No request replay** | Go offline, trigger 3–4 authed requests, come back online | **No replayed requests** in the network log; session still valid. A replay would trip the backend's token-family revocation and sign you out of every device — that is the tell | ☐ |
| P9 | **Cache purge on logout** | Sign out | `vaghty-*` caches are gone; `workbox-precache-*` **survives**; `/login` still loads offline | ☐ |
| P10 | **Purge does not block sign-out** | Cut the network mid-request, then sign out | Redirect to `/login` is immediate — the purge is fire-and-forget | ☐ |
| P11 | **Forced sign-out purges too** | Revoke the session server-side so `onAuthFailure` fires | Same as P9. This is the case that matters most | ☐ |
| P12 | **Update flow** | Deploy a rebuilt `dist` with one changed string; reload once | «نسخهٔ جدید آماده است» banner appears; the page has **not** reloaded itself out from under you | ☐ |
| P13 | **Update deferral** | Tap «بعداً», reload; repeat 3× | Dismisses cleanly, old bundle keeps working; banner returns on reload; after the 3rd dismissal it becomes non-dismissible | ☐ |
| P14 | **Update applied** | Tap «بروزرسانی» | Reloads with the new string; waiting worker gone; old precache cleaned up | ☐ |
| P15 | **Install prompt never stacks** | Sign in as a provider with an **incomplete** profile, on `/` | Only `SetupBanner` shows — no install prompt. Complete the profile, revisit on a 2nd session: the install prompt may now appear | ☐ |
| P16 | **Install prompt stays on home** | Navigate to `/calendar`, `/bookings`, `/services`, `/settings` | No install prompt on any task route | ☐ |
| P17 | **iOS install** *(real device)* | Safari → Share → Add to Home Screen | Icon is the clock mark on blue `#0077b6`, label «پنل وقتی», not a URL. Launches with no Safari chrome; splash uses `#f6f9fb` | ☐ |
| P18 | **iOS safe areas** ⚠️ | Notched iPhone, portrait then landscape | `viewport-fit=cover` is newly live, so this is a **layout change to verify, not a no-op**: bottom nav clears the home indicator; the sticky header clears the status bar; in landscape content clears the notch on the **right** (RTL); a sheet's footer buttons sit above the home indicator, and a footerless sheet's last row does too | ☐ |
| P19 | **iOS offline** | Airplane mode, relaunch from the home screen | Shell loads, offline bar shows | ☐ |
| P20 | **iOS instructions accuracy** | Trigger the install sheet on the target iOS version | The three steps match what iOS actually renders, including the English "Add to Home Screen" / "Add" labels | ☐ |
| P21 | **Android install + theming** | Chrome on a real device | Install bar per policy; `appinstalled` suppresses it permanently; `theme_color` `#0077b6` tints the status bar; maskable icon is not cropped (DevTools → Manifest → "Show only the minimum safe area for maskable icons") | ☐ |
| P22 | **Install guide — reachable from Settings** | Settings → «نصب روی گوشی» → «راهنمای نصب روی گوشی» | Guide opens. Also confirm it opens while an update banner is showing, and after the install banner has been dismissed — it is mounted independently of both | ☐ |
| P23 | **Install guide — per-OS branches** | Open the guide on iOS Safari, Android Chrome, an in-app browser (open the panel link from a Telegram message), and desktop | Each shows steps matching that browser's real UI, with the share/menu glyph on the first step. In-app browsers get the **«اول این صفحه را در Chrome/Safari باز کنید»** branch, not impossible A2HS steps. On Chromium a «نصب» button appears above the steps and fires the native prompt | ☐ |
| P24 | **Install guide — already installed** | Launch from the home screen, then open the guide | Shows «نصب شده است» and the tips — no install steps, no benefits list | ☐ |
| P25 | **Guide does not overpromise notifications** ⚠️ | Read the tips section | The «نصب پنل جای پیامک‌های یادآوری را نمی‌گیرد» line is present. Push is not built; a provider who stops relying on SMS reminders because they installed the panel would miss appointments | ☐ |
| P26 | **Dev-scope collision** | `VITE_PWA_DEV=1 yarn dev` in both apps; open `providers.localhost:5174` and `clients.localhost:5173`; then plain `localhost:5174` | Two independent registrations. On plain `localhost` the dev guard unregisters rather than serving the sibling app's stale shell | ☐ |

## Budget gate (blocking)

- [ ] Entry chunk ≤ 110 KB gzip — last measured **72.4 KB**
- [ ] Largest lazy chunk ≤ 45 KB gzip — last measured **7.1 KB**
- [ ] CSS ≤ 22 KB gzip — last measured **8.4 KB**
- [ ] `yarn lint && yarn test && yarn build` clean

## Known platform behaviour — not bugs

- **iOS storage eviction.** Safari evicts origin storage after ~7 days without a visit, and has
  historically wiped installed-PWA storage on OS updates. That takes `vaghty.p.rt` with it, so a
  provider who opens the panel twice a week may report being logged out repeatedly on iPhone.
  `RequireAuth` degrades to the login screen correctly. Nothing at this layer can fix it.
- **No `beforeinstallprompt` on iOS.** There is no API, and no way to detect whether the user
  already installed. The manual instruction sheet is the only option.
- **`theme_color` is ignored by iOS.** The status bar takes the `<body>` background instead.

- Run date: ____________   Tester: ____________   Build: ____________
