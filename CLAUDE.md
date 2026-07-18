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
- Glass (`.vg-glass`) is **chrome only** — sidebar, topbar, sheets, popovers, KPI
  tiles. Repeating rows use `.vg-panel` (opaque). See roadmap §0.1.
- `#00b4d8` is banned as light-mode text (2.49:1). Fill and stroke only.
- Status is never communicated by color alone.
- Logical properties only: `ps-*`, `pe-*`, `text-start`.
- Raw hex or px in a component is a bug — use semantic tokens or `.vg-*` recipes.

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
onboarding, home, calendar (day + week), services, schedule.

Pending: bookings detail (5), stats (7), clients CRM (8), earnings (9),
profile/settings (10), polish (11), and the calendar month view. Routes for unbuilt
phases render a `Placeholder` naming their phase. See `docs/roadmap.md` §8b.

Backend extensions B1–B11 (`docs/roadmap.md` §4) are specified but **not yet
implemented**; the API modules that call them are written and typed but will 404
until the backend work lands. Two places already degrade gracefully rather than
break: `useAgenda` composes B6 from three real endpoints, and the onboarding
username step falls back to format-only validation when B10 (`checkUsername`) 404s.
