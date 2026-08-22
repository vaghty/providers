# Vaghty — Providers Dashboard

Provider-facing dashboard for `providers.vaghty.com`. Persian-only, RTL.
**`docs/roadmap.md` is authoritative** — read it before touching this app.

## Locked stack

Vite 8 + `@vitejs/plugin-react-swc`, React 19, strict TS, Tailwind v4 (`@theme`),
`wouter`, Yarn (node-modules linker). Runtime dependencies are exactly three:
`react`, `react-dom`, `wouter`. That count does not go up without a written
justification in `docs/roadmap.md`.

**Banned:** axios, date libraries, state-management libraries, i18n libraries,
component libraries, icon libraries, charting libraries.

## Hard rules (grep-enforced)

| Rule | Single allowed site |
| --- | --- |
| `fetch` | `src/api/` only |
| Rial → Toman (÷10) | `formatToman` / `tomanValue` in `domain/money.ts` |
| Toman → Rial (×10) | `tomanToRial`, used only by `components/MoneyInput.tsx` |
| Timezone / Jalali math | `domain/time.ts` |
| Persian copy | `lib/strings.ts` |

- **The 50,000 Toman flat platform fee no longer exists.** Generation 3 replaced it
  with a deposit model: the client pays a deposit plus «ضمانت نوبت» into escrow, owes
  the remainder at the chair, and Vaghty takes a percentage commission out of escrow
  on a client's first Vaghty-sourced booking only. `providerMoneyView` in
  `features/bookings/reservationActions.ts` is the single derivation; `public/config`
  still returns `bookingFeeRial: 0` for one release so a stale cached bundle parses.
- «ضمانت نوبت» is charged to the CLIENT on the service price and is not provider
  revenue. It is always its own labelled line and is never folded into a price or
  into the deposit.
- Escrow and the remainder are shown as two figures, never as one total: escrow is
  collected, the remainder depends on the client turning up.
- Never derive a weekday with `getUTCDay()` on a Tehran day-start instant — it is off
  by one. Use `tehranWeekday()` in `domain/time.ts`.
- **`backdrop-filter` is chrome only** — sidebar, topbar, sheets, popovers, KPI
  tiles, via `.vg-glass`. Repeating rows use `.vg-panel`, which is translucent
  (`--color-surface-veil`) but carries **no blur**. Alpha is free; a blur per
  row is what kills scroll on mid-range Android. Never add `backdrop-filter` to
  `.vg-panel` or `.vg-card`. See roadmap §0.1 as amended by §0.5.
- `.vg-glyph-field` must never carry `contain: paint` — it forms a Backdrop
  Root in some engines and the glass would stop sampling the ambient field,
  making the effect vanish rather than degrade. See roadmap §0.5.
- `--accent-500` `#0ba3ff` is banned as light-mode text (2.57:1). Fill and stroke
  only; light-mode accent text is `--accent-700` `#005385`. (This replaced the
  identical ban on the retired `#00b4d8`.)
- Status is never communicated by color alone.
- Onboarding must never be a gate. Every step is skippable and `RequireAuth`
  checks authentication only — a redirect keyed on `profileComplete` makes the
  wizard inescapable. See `docs/roadmap.md` §8b.
- Money inputs always show the amount in Persian words (`numberWords.ts`); an
  extra zero is invisible in digits alone.
- Logical properties only: `ps-*`, `pe-*`, `text-start`.
- Raw hex or px in a component is a bug — use semantic tokens or `.vg-*` recipes.
- **`src/ui/`, `src/styles/system.css`, `src/styles/brand.css`, `src/dev/SystemGallery.tsx`,
  `src/components/Brand*.tsx` and `src/app/retireSplash.ts` are GENERATED** from
  `tools/ds/` and `tools/brand/` at the repo root, identically into both apps. Edit the
  generator, run `node tools/ds-sync.mjs` / `node tools/brand-sync.mjs`, and the change
  lands in `customers/` too — which is the point. `yarn lint:tokens` fails on a hand-edit.
- **`src/api/generated.ts` is generated** from the API's OpenAPI document by
  `yarn openapi` in `api/`. `src/api/types.ts` is a thin alias layer over it; a
  hand-written shape that mirrors a response body belongs in neither.
- **Never put a background on a page root.** `body` already paints
  `--color-bg`, and an opaque fill on a root div paints *over* every
  `fixed -z-10` layer beneath it. This silently killed the landing page's
  ambient wash for its whole life. See `docs/roadmap.md` §0.4.
- Ambient glyphs are inner-SVG **fragments, not components** — swapping a
  component restarts the running CSS animation as a visible pop. See the doc
  comment in `components/brandGlyphs.tsx`.

## PWA invariants

The panel is installable and has an offline shell (`vite-plugin-pwa`, devDependency only —
the runtime three are unchanged). Three rules hold the design together:

1. **Nothing from the API touches disk.** The service worker has exactly one runtime rule:
   `NetworkOnly` for everything cross-origin. There is deliberately no uploads-image
   exception here, unlike `clients/` — everything this app fetches is behind auth, and the
   invariant is only worth having if it is absolute and auditable in one line. Cache Storage
   is unencrypted and outlives a logout; a provider's client list and phone numbers must not
   sit on a shared or resold handset.
2. **No request replay, retry, or background sync.** Never add a Workbox `BackgroundSyncPlugin`.
   The backend revokes the *entire refresh-token family* on refresh-token reuse, so a replayed
   request would sign the provider out of every device.
3. **`registerType: 'prompt'`, never `autoUpdate`.** The dashboard must never reload itself out
   from under someone editing their schedule. `applyUpdate()` in `src/pwa/registerPwa.ts` is
   the only thing that releases a waiting worker.

`signOut` also calls `purgeRuntimeCaches()` (`src/pwa/purge.ts`) — defence in depth on top of
rule 1. It deletes `vaghty-*` caches only; the Workbox precache holds nothing but public build
output and is kept so the offline shell survives.

The install guide (`src/pwa/InstallGuide.tsx`) is per-OS and reachable two ways: the banner on
`/`, and a permanent card in Settings — which is why it is mounted independently of the banner.
`src/pwa/platform.ts` distinguishes in-app browsers and non-Safari iOS from the installable
cases; those get "open this in Chrome/Safari first" instructions rather than steps they cannot
follow, and the banner never fires for them.

**The guide states that installing does not replace SMS reminders.** Push is not built. Keep
that line if the guide is edited — a provider who stops relying on SMS because they installed
the panel would miss appointments.

Icons, favicons and the logo assets are generated by `node tools/brand-sync.mjs`
(repo root) from `tools/brand/mark-paths.json`. `src/pwa/manifest.ts`
and `src/pwa/denylist.ts` are imported by *both* `vite.config.ts` and their unit tests.

**iOS caveat worth knowing before debugging:** Safari evicts origin storage after ~7 days
without a visit, and has historically wiped installed-PWA storage on OS updates. That takes
`vaghty.p.rt` with it, so a provider who opens the panel twice a week may report "it keeps
logging me out on iPhone". `RequireAuth` degrades to the login screen correctly — this is
platform behaviour, not an auth bug, and nothing at this layer can fix it.

## Local dev

```bash
cp .env.example .env
yarn install
yarn dev          # port 5174, strict — 5173 belongs to clients/
yarn lint && yarn test && yarn build   # run all three after every phase
```

Storage keys are namespaced `vaghty.p.*` because in dev this app and `clients/`
share `localhost` and would otherwise overwrite each other's session.

`/dev/gallery` (DEV-only) renders every token and primitive in both themes.

## Status

Built: scaffold + tokens, primitives, API/session/shell, OTP login, landing page,
onboarding (skippable + resumable), home, calendar (day + week), services,
schedule, settings (incl. sign-out and username change).

Also built: free-vs-paid booking gating (payments are off until a gateway
lands), and calendar sync — an ICS subscription feed plus provider SMS
reminders. See `docs/roadmap.md` §8a for why those are two separate mechanisms.

Also built: the ambient glyph backdrop on all three surfaces (dashboard,
landing, login) — 16 trade glyphs, pure CSS lifecycle, inset clear of the glass
chrome on the authenticated shell. It deliberately contradicts §1's motion rule;
`docs/roadmap.md` §0.4 records why and the constraints attached.

Also built: **earnings (phase 9)** — the four-number money position, payout history,
wallet ledger and IBAN registration/verification, plus the remainder controls
(request online payment / record cash) on the booking detail.

Pending: stats (7), clients CRM (8), public-profile editor (10),
polish (11), and the calendar month view. **Full prioritised queue with
blockers: `docs/backlog.md`.** Routes for unbuilt
phases render a `Placeholder` naming their phase. See `docs/roadmap.md` §8b.

Backend extensions B6, B7, B10 and B11 have landed. B1–B5 and B8 are specified but
**not yet implemented**; the API modules that call them are written and typed but will 404
until the backend work lands. Two places already degrade gracefully rather than
break: `useAgenda` composes B6 from three real endpoints, and the onboarding
username step falls back to format-only validation when B10 (`checkUsername`) 404s.

## Design tokens — the contrast rule that outlives the port

The accent ramp moves to the landing site's azure during the Day 2–3 design port
(`docs/mvp/03-vaghty-design-and-architecture.md`). One rule survives the swap and
must not be dropped with the token that named it:

- **`--accent-500` (`#0ba3ff`) is NEVER text in light mode — 2.57:1.** Fill and
  stroke only. Light-mode accent text is `--accent-700` (`#005385`, 7.67:1).
- This replaces the identical ban on `#00b4d8` (2.33:1). Azure is *lighter* than
  the cerulean it replaces, so the hazard got worse, not better.
- In both themes the primary button is `--accent-500` fill with near-black ink
  (6.81:1) — the same declaration, no conditional. Hover inverts by theme:
  dark brightens `500 → 400`, light deepens `500 → 600`.
- Secondary ink in light mode is `--l-500` `#626e7e` (4.88:1), **not** `#6b7787`
  — that measured 4.28:1 and was caught by the audit before it shipped.

Every pair is asserted in `tools/contrast.mjs`. Run `node tools/contrast.mjs
--table` before changing any colour; it fails the build on a violation, and it
also fails if a *banned* pair ever becomes legible, so the ban can never quietly
turn into cargo cult.

## Local ports

`3000` api · `5173` customers (**strict**) · `5174` providers · `5175` landing ·
`5176` admin · `5432` postgres · `6379` redis · `8081` adminer · `9000/9001` minio.

`customers/` cannot move off 5173: the backend's payment-gateway callback
redirects to a fixed `http://localhost:5173/payment/...` URL. The landing site
was moved to 5175 for exactly that reason. `make doctor` from the repo root
reports what is bound.
