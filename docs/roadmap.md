# Vaghty — Providers Dashboard Roadmap

**Status:** Active — Phases 0–2 complete, Phase 3 next
**Owner:** Navid
**Version:** 1.0
**Date:** 2026-07-18
**Supersedes:** nothing. This is the first roadmap for `providers.vaghty.com`.

This document is the authoritative build plan for the provider dashboard — the app a
barber opens every morning to see who is coming, and every Thursday to see what he
earned. It defines the surface, the token system, the phase order, the acceptance
criteria per phase, and the backend extensions this app requires.

### What this document is deliberately *not*

It does not restate the product thesis, the money model, the escrow design, or the
legal framing — those live in `docs/final-product-en.md`, `docs/money-en.md`, and
`docs/backend-money-loop-roadmap.md` and are cited here, not copied. It does not
restate the backend's own conventions (`backend/docs/roadmap.md` §C) beyond the
points this app must code against. It is not a design spec for the Booking surface —
that is `docs/design-system.md` §4.1 and is not touched by this work.

---

## 0. Two decisions that override existing docs

Both were made by the founder on 2026-07-18, after `docs/design-system.md` was
written. They are recorded here rather than silently applied, because a spec that gets
contradicted without a paper trail is worse than one that was never written.

### 0.1 The Workspace surface is now Liquid Glass, not flat-light

`docs/design-system.md` §4.2 specifies the providers surface as light, dense, and
explicitly **low-glow** — "glass/blur/glow that reads premium in a hero screen becomes
visual noise across dozens of table rows checked all day." That reasoning is sound and
this roadmap does not pretend otherwise. **It is overridden.** The founder wants an
Apple-Liquid-Glass surface with both light and dark modes.

The override is accepted with one engineering constraint attached, because the original
warning was correct about the actual failure mode: **glass is a chrome material, not a
content material.** It is applied to elevated, floating, low-count surfaces — the
sidebar, the top bar, sheets, popovers, the command palette, sticky action bars, KPI
tiles. It is **never** applied to a repeating row. Data tables, agenda rows, and list
items render on an opaque `--color-surface` with hairline separators. A table trying to
render inside blur is the specific thing §4.2 was protecting against, and that
protection survives the override.

Every glass tier also has a `prefers-reduced-transparency` fallback to a solid fill, and
`backdrop-filter` is capped at two stacked layers deep — nested blur is the single
fastest way to destroy scroll performance on the mid-range Android hardware this market
actually runs.

> **Amended by §0.5 (2026-07-19).** Repeating rows are now *translucent* — but still
> carry **no `backdrop-filter`**. The sentence above conflated two things: transparency
> and blur. Only the blur was ever the performance problem. Alpha compositing is
> effectively free and scales to hundreds of rows, so the content tier can show the
> ambient field through it without paying the cost this paragraph is guarding. The
> actual rule, restated: **`backdrop-filter` is chrome-only.** That is unchanged and
> still absolute.

### 0.2 The accent hue changes from green to blue

`design-system.md` §3 defines one accent hue (`--vg-green-500: #1fa85a`) shared by both
surfaces, so a provider never relearns a color. The founder has specified a blue palette
for this app:

```
#03045e   #0077b6   #00b4d8   #90e0ef   #caf0f8
```

**Consequence to accept knowingly:** the Booking surface (clients app) stays green.
Vaghty will ship with two accent hues across two surfaces. That is a real brand cost.
It is mitigated by the one rule that actually matters for comprehension — **status
colors do not change.** Amber still means held/pending, red still means taken/blocked,
on both surfaces. A barber who learns "yellow = not paid yet" on his phone reads it the
same way on his dashboard. The accent is decoration; the status colors are language.

**Open decision #1:** whether the clients app is eventually re-skinned to blue for brand
unity, or the two-hue split is made deliberate (blue = "your business", green = "book
now"). Not resolved by this document. Do not act on it during this build.

---

## 1. Surface definition

| | Booking (clients) | **Workspace (providers)** |
|---|---|---|
| Job | convert a stranger in 90 seconds | run a business, every day, fast |
| Material | dark glass, hero-scale | **light/dark liquid glass on chrome; opaque on data** |
| Density | generous | **dense — more rows per screen than feels comfortable at first** |
| Motion | entrance animation, staged | **near-zero; 120–180ms, functional only** |
| Accent | `#1fa85a` green | **`#0077b6` blue** |
| Theme | light default + dark | **light + dark, full parity, user-toggled** |
| Radii | 26 / 18 / 12 | **18 / 12 / 8 — tighter, more tool-like** |
| Sessions | one, then leave | many per day, years long |

The last row is the one that governs every judgement call. This app is used by the same
person thousands of times. Anything that delights on visit one and costs 200ms on visit
two thousand is a net loss. **When density and beauty conflict, density wins.**

---

## 2. Locked technical decisions

Inherited from `docs/roadmap-v1-core.md` Phase 2 and the clients app, with the
deviations noted.

| Concern | Decision |
|---|---|
| Build | Vite 8 + `@vitejs/plugin-react-swc` |
| Framework | React 19, TypeScript strict (`noUncheckedIndexedAccess` on) |
| Styling | Tailwind v4 via `@theme` in one `theme.css`. No CSS modules, no CSS-in-JS |
| Routing | `wouter` |
| Data | hand-rolled typed `fetch` wrapper, ported from `clients/src/api/http.ts` |
| State | React context for session + theme only; local state everywhere else |
| Dates | native `Intl`, `fa-IR-u-ca-persian`, `Asia/Tehran`. Zero date libraries |
| Charts | **hand-rolled SVG.** No charting library — see §2.1 |
| Package manager | Yarn |
| Dev port | **5174** `strictPort` (5173 is reserved by clients for the payment callback) |
| Storage keys | **namespaced `vaghty.p.*`** — see §2.2 |
| Tests | Vitest, pure-logic only |

**Banned:** axios, date libraries, state-management libraries, i18n libraries,
component libraries, icon libraries, charting libraries. Runtime dependencies are
`react`, `react-dom`, `wouter` — the same three the clients app ships, and the count
does not go up without a written justification in this file.

### 2.0 Justification: `vite-plugin-pwa` (dev dependency)

Required by the policy above. Added when the panel was made installable. The runtime
dependency count is unchanged — this is build-time only.

**What it does here:** generates `sw.js` and `manifest.webmanifest` at build time. Nothing it
ships is imported by application code.

**Why not hand-written.** Everything else in this feature is: the registration and update
handshake in `src/pwa/registerPwa.ts` is ~40 lines against the native `navigator.serviceWorker`
API, and the manifest is typed data in `src/pwa/manifest.ts`. The part that is genuinely
painful by hand is the precache manifest — it must enumerate every content-hashed chunk
including the ten lazy route chunks, with a fresh revision per build. Doing that ourselves
means writing a Rollup plugin plus a worker to consume it: reimplementing Workbox, with a bug
surface, to avoid a build-time dependency.

**Cost to the bundle: zero.** `strategies: 'generateSW'` emits `sw.js` and `workbox-*.js` as
separate top-level files the app never imports. We deliberately do **not** use
`virtual:pwa-register`, which would pull `workbox-window` (~2 KB gzip) into the app bundle to
duplicate `registerPwa.ts`. Measured entry chunk after the change: **72.4 KB gzip** against the
§2.3 budget of 110 KB; CSS 8.4 of 22 KB; largest lazy chunk 7.1 of 45 KB.

**Escape hatch:** removing it means deleting the `VitePWA({...})` block and shipping one build
with `selfDestroying: true` first (see `docs/server.md` §9.2). The `src/pwa/` modules do not
depend on it.

### 2.1 Why no charting library

The stats screen needs a bar chart, a line chart, a donut, and a heatmap. Recharts is
~95 KB gzip; a bar chart is a `<rect>` in a loop. The `dataviz` skill is loaded before
any chart work and its palette rules are applied to the blue ramp, but the rendering is
plain SVG in `features/stats/charts/`. Four small pure components with unit-testable
scale functions cost less than one dependency and match the bundle budget the project
has held since V1.

### 2.2 Storage-key collision — a real bug, not a nicety

`providers.vaghty.com` and `vaghty.com` are different origins in production, so
`localStorage` does not collide there. **In local development they are both
`localhost` and it does collide** — logging into the dashboard would silently
overwrite the clients app's session and vice versa, producing a confusing "I got
logged out and my role is wrong" bug on every context switch. All keys in this app are
prefixed: `vaghty.p.at`, `vaghty.p.rt`, `vaghty.p.theme`.

### 2.3 Bundle budget

| Asset | Budget |
|---|---|
| Entry JS (shell + auth + agenda) | ≤ 110 KB gzip |
| Any lazy route chunk | ≤ 45 KB gzip |
| CSS | ≤ 22 KB gzip |
| Fonts | 2 × woff2, `font-display: swap` |

Higher than the clients app's 85 KB because a dashboard is a returning-user app behind
a warm cache, not a cold-loaded shared link. It is still a stated number — an unbounded
dashboard bundle is how every one of these apps ends up at 2 MB.

---

## 3. Token system

Three layers, per `design-system.md` §2: primitives → semantic → recipes. Components
reference semantic tokens or `.vg-*` recipes. **A raw hex or px value in a component is
a bug**, caught by review.

### 3.1 Primitives

The founder's five colors are the anchors. A usable UI needs a full ramp, so the scale
below interpolates and extends them; the five anchors are marked.

```css
--vg-blue-50:  #f0fbfe;
--vg-blue-100: #caf0f8;  /* ANCHOR */
--vg-blue-200: #90e0ef;  /* ANCHOR */
--vg-blue-300: #48cae4;
--vg-blue-400: #00b4d8;  /* ANCHOR */
--vg-blue-500: #0096c7;
--vg-blue-600: #0077b6;  /* ANCHOR — primary accent */
--vg-blue-700: #023e8a;
--vg-blue-800: #03045e;  /* ANCHOR — deepest ink */
--vg-blue-900: #02033f;
--vg-blue-950: #010226;

--vg-slate-0:   #ffffff;
--vg-slate-50:  #f6f9fb;
--vg-slate-100: #eaf1f6;
--vg-slate-200: #d3e0ea;
--vg-slate-300: #a9bccb;
--vg-slate-400: #7b91a3;
--vg-slate-500: #56697a;
--vg-slate-600: #3c4c5a;
--vg-slate-700: #26323d;
--vg-slate-800: #172029;
--vg-slate-900: #0d141b;
--vg-slate-950: #070c11;

--vg-amber-500: #d9a628;   /* held / pending — SAME as Booking surface */
--vg-red-500:   #e2504f;   /* reserved / error / destructive — SAME */
--vg-green-500: #1fa85a;   /* success / completed / paid-out */
```

### 3.2 Contrast verified at token-definition time

Per `design-system.md`, accessibility is a token-level property, checked when the token
is written, not discovered in an audit later.

| Pair | Ratio | Verdict |
|---|---|---|
| `#03045e` on `#f6f9fb` (body text, light) | 17.4:1 | ✅ AAA |
| `#0077b6` on `#ffffff` (accent text/link, light) | 4.87:1 | ✅ AA |
| `#ffffff` on `#0077b6` (primary button, light) | 4.87:1 | ✅ AA |
| `#56697a` on `#ffffff` (soft text, light) | 5.9:1 | ✅ AA |
| `#7b91a3` on `#ffffff` (faint text, light) | 3.4:1 | ⚠️ **decorative only — never informational text** |
| `#caf0f8` on `#03045e` (body text, dark) | 15.6:1 | ✅ AAA |
| `#00b4d8` on `#070c11` (accent, dark) | 8.1:1 | ✅ AAA |
| `#00b4d8` on `#ffffff` | 2.49:1 | 🔴 **banned as light-mode text.** Fill/stroke only |
| `#03045e` on the veil tier at worst case (light) | 17.75 → **16.74**:1 | ✅ AAA |
| `#56697a` on the veil tier at worst case (light) | 5.68 → **5.35**:1 | ✅ AA — the worst pair on either theme |
| `#caf0f8` on the veil tier at worst case (dark) | 15.16 → **14.95**:1 | ✅ AAA |
| `#8fb0c4` on the veil tier at worst case (dark) | 8.02 → **7.92**:1 | ✅ AAA |

The four veil rows measure text on `.vg-card` / `.vg-panel` with an ambient glyph at
its **peak** alpha sitting directly underneath — the worst ground the translucent
content tier can produce (§0.5). The arrow is opaque → over-glyph. The cost is at most
a third of a stop and the binding pair is light-mode soft text at 5.35:1. **Re-derive
these before lowering `--color-surface-veil`'s alpha or raising the glyph opacity
band**; they are the reason both numbers are where they are.

The last two rows are the trap in this palette: `#00b4d8` is the most attractive color
in the set and is unusable for text on light. It is the dark-mode accent and a
light-mode *fill*. Enforce by review.

### 3.3 Semantic tokens

```css
/* ---------- LIGHT (default) ---------- */
@theme {
  --color-bg:            var(--vg-slate-50);
  --color-bg-deep:       var(--vg-slate-100);
  --color-surface:       var(--vg-slate-0);      /* opaque — rows, tables, cards */
  --color-surface-hover: rgba(0, 119, 182, 0.05);
  --color-surface-sunken:var(--vg-slate-100);

  /* glass tier — chrome only, never repeating rows */
  --color-glass-fill:    rgba(255, 255, 255, 0.66);
  --color-glass-rim:     rgba(255, 255, 255, 0.85);
  --color-glass-tint:    rgba(202, 240, 248, 0.30);
  --glass-blur:          22px;
  --glass-saturate:      165%;

  --color-border: rgba(3, 4, 94, 0.11);
  --color-hair:   rgba(3, 4, 94, 0.07);

  --color-accent:        var(--vg-blue-600);
  --color-accent-hover:  var(--vg-blue-700);   /* DARKER on light, not lighter */
  --color-accent-ink:    var(--vg-slate-0);
  --color-accent-wash:   rgba(0, 119, 182, 0.09);
  --color-accent-bright: var(--vg-blue-400);   /* fills/strokes only, never text */

  --color-text:       var(--vg-blue-800);
  --color-text-soft:  var(--vg-slate-500);
  --color-text-faint: var(--vg-slate-400);     /* decorative only, 3.4:1 */

  --color-held:        #8a5a0f;                /* darkened amber for AA on white */
  --color-held-bg:     rgba(217, 166, 40, 0.16);
  --color-reserved:    #b03a30;
  --color-reserved-bg: rgba(226, 80, 79, 0.10);
  --color-success:     #167a43;
  --color-success-bg:  rgba(31, 168, 90, 0.11);
  --color-inactive-text: var(--vg-slate-400);
  --color-inactive-bg:   var(--vg-slate-100);

  --radius-lg: 18px;  --radius-md: 12px;  --radius-sm: 8px;
  --ease: cubic-bezier(0.2, 0.7, 0.3, 1);      /* same easing as Booking */
  --font-sans: 'Vazirmatn', -apple-system, 'Segoe UI', sans-serif;

  --shadow-card: 0 1px 2px rgba(3,4,94,0.05), 0 4px 12px -4px rgba(3,4,94,0.07);
  --shadow-pop:  0 2px 8px rgba(3,4,94,0.07), 0 20px 40px -16px rgba(3,4,94,0.18);
  --glow-focus:  0 0 0 3px rgba(0, 119, 182, 0.28);
}

/* ---------- DARK ---------- */
[data-theme='dark'] {
  --color-bg:            #05081a;   /* blue-black, derived from #03045e */
  --color-bg-deep:       #03051040;
  --color-surface:       #0b1230;
  --color-surface-hover: rgba(0, 180, 216, 0.08);
  --color-surface-sunken:#080d24;

  --color-glass-fill: rgba(12, 20, 52, 0.60);
  --color-glass-rim:  rgba(144, 224, 239, 0.14);
  --color-glass-tint: rgba(0, 119, 182, 0.16);

  --color-border: rgba(144, 224, 239, 0.13);
  --color-hair:   rgba(144, 224, 239, 0.08);

  --color-accent:        var(--vg-blue-400);   /* #00b4d8 — brighter on dark */
  --color-accent-hover:  var(--vg-blue-300);
  --color-accent-ink:    #02132a;
  --color-accent-wash:   rgba(0, 180, 216, 0.14);
  --color-accent-bright: var(--vg-blue-200);

  --color-text:       var(--vg-blue-100);      /* #caf0f8 */
  --color-text-soft:  #8fb0c4;
  --color-text-faint: #6b8598;

  --color-held: #e5b84a;  --color-held-bg: rgba(217,166,40,0.15);
  --color-reserved: #f2706b; --color-reserved-bg: rgba(226,80,79,0.14);
  --color-success: #45c983; --color-success-bg: rgba(31,168,90,0.14);

  --shadow-card: 0 1px 0 rgba(144,224,239,0.06) inset, 0 10px 26px -18px rgba(0,0,0,0.9);
  --shadow-pop:  0 1px 0 rgba(144,224,239,0.08) inset, 0 28px 56px -24px rgba(0,0,0,0.95);
  --glow-focus:  0 0 0 3px rgba(0, 180, 216, 0.32);
}
```

### 3.4 The glass recipe

```css
.vg-glass {
  background:
    linear-gradient(180deg, var(--color-glass-rim), transparent 40%),
    linear-gradient(0deg,   var(--color-glass-tint), transparent 36%),
    var(--color-glass-fill);
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  border: 1px solid var(--color-glass-rim);
  box-shadow: inset 0 1px 0 var(--color-glass-rim), var(--shadow-card);
}
@media (prefers-reduced-transparency: reduce) {
  .vg-glass { background: var(--color-surface); backdrop-filter: none; }
}
```

Applied to: sidebar, topbar, sheets, popovers, command palette, KPI tiles, sticky
bars, toasts. **Not applied to:** table rows, agenda rows, list items, anything that
appears more than ~8 times on a screen.

### 3.5 Provenance

`providers/src/styles/theme.css` opens with:

```css
/* Tokens sourced from providers/docs/roadmap.md §3.
   This surface deliberately diverges from docs/design-system.md §4.2 —
   see providers/docs/roadmap.md §0 for the override and its rationale.
   Do not hand-edit values here without updating §3 in the same commit. */
```

---

## 4. Backend extensions

The backend is declared done for V1 and its §J explicitly scopes out provider
analytics. Booksy-grade screens cannot be built against it as-is. The founder has
approved extending it. Each extension below states what it unblocks and why the
frontend cannot do it alone.

| # | Endpoint | Unblocks | Why not client-side |
|---|---|---|---|
| B1 | `GET /providers/me/stats/summary?from&to` | KPI row, home screen | Requires aggregate over unbounded reservation history; paginating 100-at-a-time to sum revenue is wrong past a few weeks |
| B2 | `GET /providers/me/stats/timeseries?from&to&bucket=day\|week` | revenue + bookings charts | Same |
| B3 | `GET /providers/me/stats/breakdown?from&to` | top services, busiest hours, no-show rate, repeat-client % | Same |
| B4 | `GET /providers/me/clients?page&limit&q&sort` | CRM list | Needs `GROUP BY client` with counts and last-visit; not derivable from a paginated reservation feed |
| B5 | `GET /providers/me/clients/:id` | client detail — history, lifetime value, no-show count | Same |
| B6 | `GET /providers/me/agenda?from&to` | calendar day/week/month | Unpaginated, bounded-range fetch. The paginated list endpoint cannot render a month grid |
| B7 | `GET /providers/me/earnings` | earnings screen | `Reservation.settlementProviderPayableRial` is not exposed on any DTO, so "pending, not yet paid out" is unqueryable today |
| B8 | `GET/PATCH /providers/me/notifications` (+ `unread-count`) | notification center | `Notification` rows exist with zero controllers |
| B9 | `POST /providers/me/reservations` (walk-in / manual) | provider-created bookings | `POST /reservations` is `@Roles('client')`; today a provider must fake a `custom_block` exception |
| B10 | `GET /providers/me/username/available?u=` | username picker | `RESERVED_USERNAMES` is server-only; the only test today is an irreversible POST |
| B11 | `PATCH /providers/me/photos/order` | gallery reorder / cover photo | `sortOrder` is append-only |

All follow `backend/docs/roadmap.md` §C without exception: controller validates and
delegates, service never touches TypeORM, one repository per entity, `*Rial` bigint,
UTC in / Tehran at the edge, `{ error: { code, message } }` envelope, `en`+`fa` i18n
keys, Swagger decorators on every DTO, `/api/v1` versioning.

**Explicitly NOT extending the backend for:** reviews, waitlist, buffer time,
multi-staff, media posts, shop, subscription billing. Those are V2–V4 in
`docs/roadmap-v2..v5` and pulling them forward would re-open scope this project has
already closed. The dashboard ships without them.

---

## 5. Information architecture

```
providers.vaghty.com
│
├── /                         LANDING when anonymous · HOME when signed in
│     One canonical URL for the product rather than a /dashboard split.
│     Marketing surface: hero, problem, 3-step how, features, pricing, FAQ.
│     Leads with the no-show wedge per docs/final-product-en.md §2 — the
│     calendar is table stakes and is never the headline.
│
├── /login                    OTP, role=provider
├── /onboarding               first-run wizard (gated on profileComplete=false)
│     ├─ 1 identity           display name + category
│     ├─ 2 username           claim slug — SET ONCE, heaviest warning in the app
│     ├─ 3 services           at least one; name / duration / price / isFullPrice
│     ├─ 4 hours              weekly template
│     └─ 5 profile            bio, address, photos → "you're live"
│
├── /                         HOME — today at a glance
│     KPI row · next appointment · today's agenda · alerts · quick actions
│
├── /calendar                 THE core screen
│     ├─ day      agenda, time-ruler, drag-free
│     ├─ week     7-column grid
│     └─ month    density heatmap → drills into day
│
├── /bookings                 list view — filter status/date/service, search
│     └── /bookings/:id       detail — client, line items, money breakdown, actions
│
├── /clients                  CRM list — search, sort by visits/spend/last-seen
│     └── /clients/:id        history, lifetime value, no-show count, private note
│
├── /services                 list, reorder, add/edit, soft-delete, isFullPrice
├── /schedule                 weekly hours editor + exceptions/time-off calendar
├── /stats                    revenue, bookings, no-show rate, top services, peak hours
├── /earnings                 pending escrow · settled · payout history · fee lines
├── /profile                  public profile editor + live preview + gallery
└── /settings                 account, theme, language, notifications, sign out
```

Navigation: persistent glass sidebar ≥1024px (RTL — anchored right), bottom tab bar
below that with the five highest-frequency destinations (home, calendar, bookings,
clients, more). A `⌘K` command palette reaches everything.

---

## 6. Phases

Each phase is independently shippable and ends with `yarn lint && yarn test && yarn
build` green plus its stated DoD. Commit prefix `providers:`.

---

### Phase 0 — Scaffold and token system

**Objective:** an empty app that already looks like the finished product's chrome.

- `yarn create vite` → React + TS + SWC. Add `wouter`, `@tailwindcss/vite`, eslint flat
  config, prettier — mirror `clients/` configs exactly, changing only the port (5174),
  the storage prefix, and the app name (`vaghty-providers`).
- `src/styles/theme.css` — full §3 token set, light + dark, provenance comment.
- `src/lib/theme.ts` — ported from clients, key `vaghty.p.theme`. Inline boot script in
  `index.html` so there is no flash of wrong theme.
- Self-host Vazirmatn 400/700 woff2 in `public/fonts`.
- `index.html` — `lang="fa" dir="rtl"`.
- `src/dev/Gallery.tsx` at `/dev/gallery`, DEV-gated so Rollup drops it in prod.

**✅ DoD:** `/dev/gallery` renders every token swatch, both themes, toggled live; the
contrast table in §3.2 is reproducible by eye; `yarn build` emits < 60 KB gzip JS.

---

### Phase 1 — Primitives

**Objective:** the component vocabulary, before any feature uses it.

`Button` (primary/secondary/ghost/danger × sm/md/lg, loading, block) · `Card` ·
`GlassPanel` · `Input` `Textarea` `Select` `Toggle` `Checkbox` `NumberInput` ·
`MoneyInput` (Toman-facing, Rial-emitting — see §7) · `Sheet` (bottom on mobile, side
on desktop) · `Modal` · `Popover` · `Tooltip` · `Tabs` · `SegmentedControl` ·
`Badge`/`StatusChip` · `Avatar` · `Table` (opaque rows, sticky header, hover, empty,
loading) · `Skeleton` `Spinner` `EmptyState` `ErrorState` · `Toast` + `ToastProvider`
(this app has enough write actions to justify the context the clients app skipped) ·
`ConfirmDialog` · `Pagination` · `DatePicker` (Jalali, native `Intl`) · `TimePicker` ·
`icons.tsx` (inline SVG, no library).

Every interactive element gets hover, active, `focus-visible`, and disabled states.
State is never communicated by color alone — always color + icon or text.

**✅ DoD:** `/dev/gallery` shows every primitive in every state in both themes; keyboard
tab order is sane through the whole gallery; nothing in `components/` imports from
`features/` or `api/`.

---

### Phase 2 — API layer, session, shell

**Objective:** the app is authenticated and navigable.

- Port `api/http.ts` near-verbatim — base URL, `x-lang: fa`, Bearer injection,
  `ApiError`, **single-flight refresh-and-retry-once on 401**. The single-flight is not
  optional: the backend revokes the entire token family on refresh-token reuse, so two
  parallel refreshes log the user out.
- `api/types.ts` — every DTO from §4 and the existing contract.
- `api/{auth,providers,services,schedule,reservations,clients,stats,earnings,notifications}.ts`
- `auth/tokenStore.ts` (`vaghty.p.*`), `auth/session.tsx`, `RequireAuth` wrapper that
  also redirects `profileComplete === false` → `/onboarding`.
- `lib/strings.ts` — all Persian copy, one `as const` object. `lib/format.ts`
  (`formatToman` is the only ÷10 in this app). `lib/time.ts` (all timezone math).
- `app/App.tsx` route table, all routes lazy except home.
- Shell: `Sidebar`, `Topbar`, `BottomNav`, `CommandPalette`, `ErrorBoundary`.

**✅ DoD:** a provider can log in with OTP, land on an empty home, navigate every route,
toggle theme, and sign out. Two parallel 401s produce exactly one `/auth/refresh` call
(unit-tested). Refreshing the page keeps the session.

---

### Phase 3 — Onboarding

**Objective:** a brand-new provider goes from first login to publicly bookable without
being told what to do by a human.

Five steps, progress-visible, resumable. The username step carries a persistent,
unmissable warning that the choice is permanent, a live availability check against
**B10**, and a rendered preview of `vaghty.com/{username}`. The services step ships a
per-category starter template (docs' V2 idea, pulled forward — it costs one constant
and removes a blank-form dead end). Final step shows the live public link with a copy
button and an Instagram-bio hint, because that is the actual distribution channel.

**✅ DoD:** a fresh phone number reaches "you're live, here's your link" in under three
minutes with no prior knowledge, and `profileComplete` flips true.

---

### Phase 4 — Calendar

**Objective:** the screen the app is judged on.

Day / week / month via `SegmentedControl`, deep-linked (`/calendar?view=week&date=…`).

- **Day:** vertical time ruler at the provider's working hours ±1h, appointment blocks
  positioned by time and sized by duration, a live "now" line, non-working time hatched
  (`repeating-linear-gradient`, the same hatch language as the clients app), exceptions
  shown as blocked bands.
- **Week:** seven columns, same block model, compressed labels.
- **Month:** grid of days with a booking-density indicator and a revenue figure per day;
  tap drills into day view.
- Fed by **B6** (bounded-range, unpaginated). Polls on a visibility-aware interval —
  the backend has no realtime, and this screen sits open on a counter all day.
- Tapping a block opens the booking detail sheet.
- FAB → walk-in booking (**B9**) and block-time (exception).

Slot geometry lives in `features/calendar/calendarMath.ts` — pure, React-free,
fetch-free, unit-tested. Overlap layout, ruler bounds, and now-line position are exactly
the kind of logic that is miserable to debug through a rendered component.

**✅ DoD:** a provider opens the app in the morning and knows their entire day without
scrolling or tapping. Week and month render a full year of seeded data without jank.
`calendarMath` is at 100% branch coverage.

---

### Phase 5 — Bookings

**Objective:** every booking action, with the money legible.

List with status/date/service filters and client search. Detail view shows the client,
line items with per-service snapshot prices, and the money breakdown as **separate
labeled lines** — service price, Vaghty's 50,000 fee, what the provider receives.
Folding the fee into the price is a grep-enforced violation (`docs/design-system.md`);
the whole "you keep the full service price" proposition is only true if it is visible.

Actions, gated on state via a client mirror of the reservation state machine: record
outcome (completed / no-show), cancel with reason, call/SMS the client (post-
confirmation only — the phone-exposure rule holds in the UI, not just the DTO).

Destructive actions get a `ConfirmDialog` that names the consequence in money terms —
"cancelling refunds the client 250,000 تومان and you receive nothing" — not a generic
"are you sure".

**✅ DoD:** every reservation status renders correct available actions; recording an
outcome updates the list without a full refetch; a provider can answer "what do I
actually get from this booking" from the detail screen alone.

---

### Phase 6 — Services and Schedule

**Objective:** the provider controls what they sell and when.

- **Services:** list with drag-free reorder (up/down buttons — drag on RTL touch is a
  bug farm), add/edit sheet with a Toman-facing `MoneyInput`, duration stepper,
  `isFullPrice` toggle explained in plain Persian ("full payment" vs "deposit, rest at
  the chair"), soft-delete with an explicit note that past bookings keep their prices.
- **Schedule:** weekly template editor with multiple ranges per day, copy-day-to-day,
  bulk apply. `PUT` is a full replace — the UI must load, mutate locally, and send the
  whole set, and must surface returned `ScheduleWarning[]` as a non-blocking "these
  confirmed bookings no longer fit" panel rather than swallowing them.
- **Exceptions:** Jalali calendar picker for day-off / partial block, upcoming list,
  quick "close today".

**✅ DoD:** saving hours that orphan a confirmed booking succeeds *and* visibly warns;
a service price edit never changes a past booking's displayed price.

---

### Phase 7 — Stats

**Objective:** answer "how is my business doing" in one screen.

Load the `dataviz` skill before writing any chart code. Range selector (7d / 30d / 90d /
custom, Jalali). KPI row: revenue, bookings, no-show rate, repeat-client %, average
ticket, each with a period-over-period delta. Revenue line chart, bookings bar chart,
top-services ranked bars, busiest-hours heatmap. Fed by **B1–B3**.

Charts are hand-rolled SVG in `features/stats/charts/`, with pure scale functions in
`scales.ts`. Persian digits on every axis, Jalali date labels, `tabular-nums`, and a
`prefers-reduced-motion`-respecting draw-in. Every chart has an accessible table
fallback — a chart that only exists as pixels is unreadable to a screen reader and
unverifiable in a test.

**✅ DoD:** a provider can answer "am I busier than last month, and which service makes
me the most money" in under ten seconds. Every chart renders correctly with zero data,
one data point, and a full year.

---

### Phase 8 — Clients CRM

**Objective:** turn a reservation feed into a relationship.

List (B4) with search, sort by visit count / total spend / last visit, and derived
segment chips — new, regular, at-risk (no visit in 60 days), high-no-show. Detail (B5)
shows full booking history, lifetime value, no-show count, and a private provider-only
note. One-tap call, SMS, or rebook.

**✅ DoD:** a provider can find a returning client by partial name or phone in under
five seconds and see everything they have ever booked.

---

### Phase 9 — Earnings

**Objective:** "how much did I make this week, and when do I get it" — answered
entirely from this screen. That is the DoD verbatim from `docs/roadmap-v1-core.md`
Phase 5 and it is not paraphrased here.

Balance summary: pending (in escrow, outcome not yet recorded), available, paid out.
Per-reservation breakdown with the fee line visible. Payout history from
`GET /providers/me/payouts`. Escrow state explained in plain Persian — a barber who
does not understand why money is "held" will call, and one phone call costs more than
this copy did.

**✅ DoD:** the sentence above is answerable without leaving the screen or asking
anyone.

---

### Phase 10 — Profile and Settings

Public-profile editor with a **live side-by-side preview of exactly what a client
sees** — ideally the clients app's public profile component, not a lookalike that
drifts. Gallery with upload, reorder, and cover selection (**B11**). Share tools: copy
link, QR code (hand-rolled or a build-time asset — not a runtime dependency),
Instagram-bio snippet.

Settings: account, theme (light/dark/system), notification preferences, sign out,
danger zone.

**✅ DoD:** what the preview shows and what `vaghty.com/{username}` serves are the same
thing.

---

### Phase 11 — Polish and hardening

Every fetch surface has skeleton + retry-capable error + empty state. Full keyboard
navigation. `aria-label` on every icon-only control. Reduced-motion and
reduced-transparency honored. ~~Offline banner~~ — **delivered ahead of this phase** by the
PWA work; `useConnectivity` + the bar in `src/pwa/PwaSurfaces.tsx`, and both agenda polls now
pause while the API is unreachable. Bundle audit against §2.3. Lighthouse
mobile ≥ 90. A manual e2e checklist at `providers/docs/e2e-checklist.md`, mirroring the
clients app's — the honest kind, with unchecked rows for what still needs a human on a
real device.

**✅ DoD:** the app is boring to use, in the way a tool used every day should be.

---

## 7. Conventions this app enforces

Carried from `clients/docs/roadmap.md` Appendix D, plus two additions.

- `fetch` appears only in `src/api/`. Timezone math only in `lib/time.ts`. Rial→Toman
  ÷10 only in `formatToman`. Persian copy only in `lib/strings.ts`. All four are
  grep-checkable and are checked.
- **New:** `MoneyInput` displays and accepts Toman, and emits Rial. It is the only
  component that multiplies by 10, and it is unit-tested first — the Rial/Toman test is
  the first thing written in any payment work, because a silent 10× is the worst bug
  this codebase can ship.
- **New:** no `backdrop-filter` nested more than two deep.
- Strict TS, no `any`, no unexplained `!`, exhaustive switches with `never`.
- Pure logic lives in `.ts` files with no React and no fetch, precisely so it can be
  tested without rendering: `calendarMath.ts`, `scales.ts`, `format.ts`, `time.ts`,
  `reservationActions.ts`.
- Logical properties only — `ps-*`, `pe-*`, `text-start`. Never `pl/pr/text-left`.
- "Why" comments on non-obvious decisions. Never "what".

---

## 8. Open decisions

1. **Two accent hues across surfaces** (§0.2) — accept permanently, or re-skin the
   clients app to blue later. Do not act during this build.
2. **Walk-in bookings and the 50,000 fee.** A provider-created walk-in has no client
   payment and therefore no escrow. Does it incur the platform fee at all? This is a
   money-model question, not a technical one — **resolve with the founder before
   building B9, not during.** Until resolved, walk-ins are modeled as fee-free,
   payment-free calendar entries.
3. **Stats caching.** B1–B3 aggregate over the reservation table on every load. Fine at
   pilot scale, not at 500 providers. Redis-cache with a short TTL when it hurts, not
   before.
4. **Provider dark mode as the default.** Barbers work under bright shop lighting; the
   assumption that dark is preferred is unverified. Ship `system`, watch what they pick.

---

## 8a. Calendar sync & notifications

Added 2026-07-19. The founder asked for "calendar connected to their phone with
reminders and notifications automatically". No single mechanism does both, so
this is deliberately split across three.

| Mechanism | Delivers | Does NOT deliver |
|---|---|---|
| **ICS subscription feed** (`webcal://`) | bookings appear in iPhone/Google/Outlook automatically | **reliable alarms** — iOS usually ignores `VALARM` on subscribed calendars, Google ignores it outright |
| **Provider SMS reminders** (24h + 2h) | the reminder a provider actually depends on | nothing in-calendar |
| **PWA shell** *(shipped)* | an installable panel with an offline shell | **notifications of any kind** — this is installability only, no push |
| *(still deferred)* Web Push | rich in-app notifications | needs backend work (VAPID keys, a subscription table, a `PushProvider` adapter) **and** an installed PWA on iOS 16.4+ — the shell above is now the prerequisite that is no longer missing |

**The latency caveat, stated plainly because it will generate support
questions otherwise:** refresh cadence belongs to the subscriber's calendar
client, not to us. Apple honours `REFRESH-INTERVAL` (user-settable to 5 min);
**Google Calendar refreshes subscribed ICS feeds every 8–24 hours and that is
not configurable by anyone.** A booking made this morning may not surface in
Google until tomorrow. The settings card says so in Persian, and points at SMS
as the channel to rely on.

**Why not the Google Calendar API,** which would be instant and support real
reminders: it needs OAuth, a verified Google Cloud project, and — decisively —
Google's APIs are unreliable and frequently blocked from Iran. An ICS feed has
no third-party dependency and no per-vendor review.

**Security:** the feed URL's secret path segment *is* the credential (a
calendar client cannot send a bearer token). 32 random bytes, base64url.
Stored in plaintext rather than hashed — a deliberate divergence from the
refresh-token precedent, because a calendar URL must stay re-readable across
device changes, and hash-only storage would force a rotation (breaking every
subscribed device) merely to re-display it. What it grants is read access to
the provider's own booking times and client first names: no credentials, no
money movement, no write path. Rotation and revocation are one tap each.

**Open decision #6:** if a provider ever shares their feed URL and wants the
old one dead without re-subscribing every device, that is what rotation is —
there is no per-device revocation. Adequate at this scale; revisit only if it
comes up.

---

## 8b. Build log

| Phase | Status | Result |
|---|---|---|
| 0 — Scaffold + tokens | ✅ | 62.5 KB gz JS, both themes, `/dev/gallery` live |
| 1 — Primitives | ✅ | 64.2 KB gz, 69 tests |
| 2 — API / session / shell | ✅ | 71.7 KB gz, 93 tests, OTP login working |
| L — Landing page | ✅ | added to §5; not in the original plan |
| 3 — Onboarding | ✅ | 5 steps; set-once username warning; category templates |
| 4 — Calendar | ✅ | day + week, overlap layout, now-line, hatched non-working |
| 6 — Services + Schedule | ✅ | full CRUD, weekly editor, exceptions, warnings surfaced |
| H — Home | ✅ | KPI row, next appointment, today's agenda |
| C — Calendar sync + SMS reminders | ✅ | ICS feed, provider reminders — see §8a |
| 5 — Bookings list + detail | ✅ | outcome, cancel-with-reason, fee-separated money breakdown |
| A — Ambient backdrop | ✅ | 16 glyphs, 36 slots, off-glass on the shell — see §0.4 |
| 7, 8, 9, 10, 11 | ⬜ | pending — see `backlog.md` |

Entry 71.3 KB gz (budget 110), CSS 8.3 KB gz (budget 22), largest route chunk
7.6 KB gz (budget 45). 226 tests.

The entry/CSS/test figures above had drifted badly — they were last written at
Phase 5 and never updated as bookings, settings and `numberWords` landed. The
numbers here were re-measured from a clean `yarn build` on 2026-07-19. Phase A's
own contribution, isolated by building with the mount removed, is **+0.10 KB gz
entry** (a dynamic-import stub) and a 2.0 KB gz lazy chunk. If a future change
moves entry by more than a rounding error, the `lazy()` boundary has broken.

**Deviation to note:** Phase 4 shipped **day and week only — no month view**, and
`useAgenda` composes the agenda from three existing endpoints
(`/providers/me/reservations` + working-hours + exceptions) instead of B6. That
works today and keeps the swap to B6 confined to one hook, but it inherits the
100-row page cap, which is why the month view was not attempted on top of it.
Month view is blocked on B6, not deferred by preference.

### Corrections after first real use (2026-07-19)

Reported by the founder after driving the app by hand. Four were bugs, three
were product decisions that changed.

| # | Symptom | Root cause | Fix |
|---|---|---|---|
| 1 | Every route bounced to `/onboarding` | `RequireAuth` redirected while `profileComplete` was false — and the wizard had no exit, so the pages that would have *made* it true were unreachable | Redirect moved to `RootRoute`, fires **once**, keyed off a `vaghty.p.setupSeen` flag. Incomplete profile is now a dismissible banner |
| 2 | `property isFullPrice should not exist` on service create | The column existed on the entity but was never added to `CreateServiceDto`/`UpdateServiceDto`/`ServiceResponse`, and `forbidNonWhitelisted` rejects unknown fields outright | Added to all three DTOs + a `validation.boolean` i18n key that was also missing |
| 3 | Username could not be corrected | Set-once by design (`USERNAME_ALREADY_SET`) | Removed. See §0.3 |
| 4 | No way to sign out | `POST /auth/logout` existed; nothing in the UI called it | Settings page with a confirmed sign-out |

**Product changes made at the same time:**

- **Onboarding is a guide, not a gate.** Every step is skippable, each step
  saves as it completes, the step bar is clickable, and re-entry resumes at the
  first genuinely missing piece. Nothing already stored is asked for twice —
  `onboardingModel.ts` derives all of this from the server's own data, and is
  unit-tested rather than trusted.
- **Services may be free.** `priceRial: 0` was always valid server-side; the UI
  now has an explicit «رایگان» affordance and hides the full-prepayment toggle
  for a free service, where it cannot mean anything.
- **Money is spelled out in Persian words** beneath every amount input
  (`numberWords.ts`). Digits are where an extra zero hides — «۲۵۰۰۰۰۰» and
  «۲۵۰۰۰۰» look nearly identical, and the difference is a 10× mispriced
  service. Words give a second, structurally different reading of the same
  number.

### 0.3 Username is no longer set-once

**Was:** settable exactly once, while the stored value still matched signup's
placeholder.

**Now:** changeable as often as the provider likes.

The original rule protected a real thing — `vaghty.com/{username}` is what goes
in an Instagram bio, so a rename breaks every link already shared and frees the
old name for someone else to claim. But it protected it at an unacceptable
price: a provider who typoed their own shop name on day one had no way back,
and hand-editing a unique column in support is a worse answer than allowing the
change. The UI now states the consequence plainly in a destructive confirm
dialog instead of preventing the action.

**Open decision #5:** if link rot bites in practice, the fix is a redirect table
of retired usernames — not a return to set-once. Not built; not needed until
there are shared links worth preserving.

### 0.4 An ambient animated backdrop is added, against §1's motion rule

**Was:** §1 sets this surface's motion budget at "near-zero; 120–180ms,
functional only," on the grounds that the same person opens this app thousands
of times.

**Now:** an always-on field of 16 trade glyphs fades in and out behind the whole
app, ported from the clients booking SPA.

By §1's standard this is not functional motion, and that standard is not wrong —
it is a good rule about a real failure mode. The founder requested the feature
anyway. **Accepted, with two constraints that keep §1's reasoning intact:**

1. **Calibrated down, not copied.** 36 slots at 34–80px against the clients
   app's 38 at 26–72px, 14–20s cycles against 8–10s, peak opacity 0.07–0.12
   against 0.10–0.20, ±15° rotation against ±40°, ±4% scale against ±20%. The
   long cycles are what carry the constraint: the respawn rate is ~2.1/s
   against the clients app's ~4.2/s even at a comparable slot count. The target
   is grain a step above `--color-hair`, not line art. `ambientField.test.ts`
   pins the opacity band specifically, because "make it more visible" is the
   recurring request and it is the one change that would put strokes into
   competition with money figures.

   Tuned once on the founder's eye after the first pass (2026-07-19): the
   original 18 slots / 44–100px / 0.045–0.08 read too sparse and too faint on a
   real screen. Doubling the count while shrinking the glyphs keeps the field
   busy without any one mark becoming a readable object.
2. ~~**Geometrically excluded from every glass surface on the authenticated
   shell.**~~ **Reversed by §0.5** — the exclusion is gone and the field is
   full-bleed. The reasoning below is preserved because the cost it describes
   is real and was knowingly accepted, not disproved:

   > §0.1 caps `backdrop-filter` at two stacked layers because nested blur
   > destroys scroll on mid-range Android. A fixed animated layer *under* glass
   > is worse than nesting: blur is expensive to invalidate rather than to
   > hold, and content scrolling behind the topbar only invalidates it while
   > the user scrolls, whereas this invalidates it continuously on an idle
   > screen.

Landing and login are full-bleed instead: `LandingPage` already exempts itself
from §1 in its own doc comment, and `LoginPage` has no glass at all. The
backdrop suppresses its own wash on the landing page, which paints a stronger
one.

**No opt-out toggle** (founder call). `prefers-reduced-motion` and
`prefers-reduced-transparency` are still honored at the CSS level — see the
override at the end of `theme.css`, which exists because this app's reduced-
motion kill-switch uses `animation-duration: 0.01ms` rather than
`animation: none`, and combined with `animation-fill-mode: both` that would have
parked every glyph on its `opacity: 0` keyframe and blanked the field entirely.

**Load-bearing implementation detail:** the glyphs are inner-SVG *fragments*,
not components. Swapping a component would make React replace the `<svg>`
element carrying the running animation, restarting it mid-cycle as a visible
pop. See the doc comment in `brandGlyphs.tsx`.

### 0.5 The glyph field shows through cards and glass — the exclusion is dropped

**Was:** the field was inset clear of every `.vg-glass` rect, and the content
tier (`.vg-panel` / `.vg-card`) was opaque. Glyphs were visible only in the page
gutters.

**Now:** the field is full-bleed on every surface, and the content tier is
translucent. Glyphs drift *through* the sidebar, top bar, tab bar and cards.

The founder's read is that a Liquid Glass surface whose glass shows nothing
behind it is not Liquid Glass — it is a gradient. That is correct, and §0.4's
exclusion had quietly made the material decorative.

**What this costs, stated plainly.** The chrome's `backdrop-filter` now
re-samples a moving layer continuously, on an idle screen, on three elements
(sidebar, top bar, tab bar) plus any open sheet. That is exactly the cost §0.4
constraint 2 was written to avoid, and it was not avoided — it was accepted.
The bound is that it is **three elements, not three hundred**: what §0.1 was
really protecting against is `backdrop-filter` on a repeating row, and that
remains banned.

**What was kept off the table.** The content tier is translucent via a plain
alpha fill (`--color-surface-veil`), with **no** `backdrop-filter`. Alpha
compositing is effectively free; a blur per row is not. This is the entire
reason "visible under cards" is affordable at all, and it is the line not to
cross — a future change that adds `backdrop-filter: blur()` to `.vg-panel`
would look almost identical on a desktop and destroy scrolling on the hardware
this market runs. §0.1 is amended accordingly.

**Legibility.** Verified rather than assumed — four new rows in §3.2 measure
text on a card with a peak-alpha glyph directly beneath it. Worst pair is
light-mode soft text at 5.35:1, down from 5.68:1. Still AA. Those numbers are
what pin `--color-surface-veil` at 0.72/0.76 and the glyph band at 0.07–0.12;
changing either without re-deriving them is how this becomes an accessibility
regression.

**Reduced transparency** now collapses the veil to opaque *and* hides the field
entirely — with every surface opaque the glyphs would only survive in the page
gutters, which reads as debris rather than texture.

**One non-obvious trap:** `.vg-glyph-field` must never carry `contain: paint`
(it originally did). `contain: paint` forms a Backdrop Root in some engines,
which would stop the glass sampling the field and make the whole effect vanish
rather than degrade. The element is `fixed` + `overflow: hidden`, so
containment bought nothing here anyway.

---

**Bugs the phase gates caught, recorded so they are not reintroduced:**

- `startOfWeek` derived the weekday with `getUTCDay()` on a Tehran day-start
  instant. That instant is 20:30 UTC the *previous* day, so every weekday came
  back one short and every column of the week calendar would have been shifted
  by a day. Fixed by `tehranWeekday()`, which reads the weekday through `Intl`
  in `Asia/Tehran`; pinned by a regression test that asserts the two disagree.
- `formatTomanCompact` built its decimal through `toFixed` + `faDigits`, which
  emits an ASCII period inside a Persian numeral («۱.۲ م»). Now formatted
  through `Intl`, which also drops a trailing `.0` for free.
- `SessionProvider` started in `restoring` and immediately corrected to
  `anonymous` from an effect when no tokens existed — a cascading render and a
  spinner flash on every cold load for a signed-out provider. The initial state
  is now derived from storage at `useState` time.
- **The landing page's ambient wash had never rendered.** `AppShell`,
  `LandingPage` and `LoginPage` each rooted at a div carrying
  `bg-(--color-bg)`, and a `fixed … -z-10` child of an opaque-background
  element is painted over: negative-z descendants paint at step 3 of the
  stacking order, in-flow block backgrounds at step 4. The wash had been dead
  since it shipped, and it would have silently killed the Phase A backdrop the
  same way. All three roots dropped the class — `body` already paints
  `--color-bg`, which is exactly why the equivalent layer works in `clients/`,
  whose `Layout.tsx` root carries no background. **Rule: do not put a
  background on a page root.**

---

## 9. Explicitly NOT in this build

Reviews and ratings · waitlist · buffer time · multi-staff and staff permissions ·
media posts and "book this look" · the shop · subscription billing · marketplace
discovery · push notifications · a native app · English/LTR · recurring appointments ·
automated marketing campaigns.

Every one of these is a real Booksy feature and every one is a V2+ line item in
`docs/roadmap-v2-marketplace.md` through `roadmap-v5-blog.md`. The dashboard's job is
to make one barber's day work. Quality of implementation, not quantity of features.
