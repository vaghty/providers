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
| Rial → Toman (÷10) | `formatToman` / `tomanValue` in `lib/format.ts` |
| Toman → Rial (×10) | `tomanToRial`, used only by `components/MoneyInput.tsx` |
| Timezone / Jalali math | `lib/time.ts` |
| Persian copy | `lib/strings.ts` |

- The 50,000 Toman platform fee is always **a separate labeled line**, never folded
  into a service price.
- Never derive a weekday with `getUTCDay()` on a Tehran day-start instant — it is off
  by one. Use `tehranWeekday()` in `lib/time.ts`.
- **`backdrop-filter` is chrome only** — sidebar, topbar, sheets, popovers, KPI
  tiles, via `.vg-glass`. Repeating rows use `.vg-panel`, which is translucent
  (`--color-surface-veil`) but carries **no blur**. Alpha is free; a blur per
  row is what kills scroll on mid-range Android. Never add `backdrop-filter` to
  `.vg-panel` or `.vg-card`. See roadmap §0.1 as amended by §0.5.
- `.vg-glyph-field` must never carry `contain: paint` — it forms a Backdrop
  Root in some engines and the glass would stop sampling the ambient field,
  making the effect vanish rather than degrade. See roadmap §0.5.
- `#00b4d8` is banned as light-mode text (2.49:1). Fill and stroke only.
- Status is never communicated by color alone.
- Onboarding must never be a gate. Every step is skippable and `RequireAuth`
  checks authentication only — a redirect keyed on `profileComplete` makes the
  wizard inescapable. See `docs/roadmap.md` §8b.
- Money inputs always show the amount in Persian words (`numberWords.ts`); an
  extra zero is invisible in digits alone.
- Logical properties only: `ps-*`, `pe-*`, `text-start`.
- Raw hex or px in a component is a bug — use semantic tokens or `.vg-*` recipes.
- **Never put a background on a page root.** `body` already paints
  `--color-bg`, and an opaque fill on a root div paints *over* every
  `fixed -z-10` layer beneath it. This silently killed the landing page's
  ambient wash for its whole life. See `docs/roadmap.md` §0.4.
- Ambient glyphs are inner-SVG **fragments, not components** — swapping a
  component restarts the running CSS animation as a visible pop. See the doc
  comment in `components/brandGlyphs.tsx`.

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

Pending: stats (7), clients CRM (8), earnings (9), public-profile editor (10),
polish (11), and the calendar month view. **Full prioritised queue with
blockers: `docs/backlog.md`.** Routes for unbuilt
phases render a `Placeholder` naming their phase. See `docs/roadmap.md` §8b.

Backend extensions B1–B11 (`docs/roadmap.md` §4) are specified but **not yet
implemented**; the API modules that call them are written and typed but will 404
until the backend work lands. Two places already degrade gracefully rather than
break: `useAgenda` composes B6 from three real endpoints, and the onboarding
username step falls back to format-only validation when B10 (`checkUsername`) 404s.
