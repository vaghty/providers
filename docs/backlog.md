# Vaghty — Remaining Work

**Status:** Live backlog
**Owner:** Navid
**Date:** 2026-07-19

Everything not yet built, across all three codebases, in the order it should be
tackled. Ordering reflects dependency first and value second.

### What this document is deliberately *not*

It does not restate *how* to build any of these — the per-phase specs live in
`providers/docs/roadmap.md` §6, and the backend extension contracts in §4. This
is the queue, not the design.

**Legend:** ✅ ready to start · ⛔ blocked (blocker named) · 👤 needs a founder
decision, not code

---

## P0 — Launch blockers

Nothing involving money works until these land. `PAYMENTS_ENABLED=false`
currently holds the product in free-services-only mode: paid bookings are
refused at creation with `PAYMENTS_DISABLED`, and free ones confirm instantly
with no fee.

| # | Task | Where | Status | Notes |
|---|---|---|---|---|
| 1 | Payment gateway adapter behind one `EscrowGateway` port | backend | ✅ | Vandar primary, PayPing alternative — `docs/backend-money-loop-roadmap.md` M1. `vandar` exists only as a `PaymentGateway` enum member today; there is no adapter class |
| 2 | Escrow capture / hold / release + settlement wiring | backend | ⛔ needs #1 | `Payment.escrowStatus`, `settlement.calculator.ts`, `WalletLedgerEntry` are all modeled but have **zero HTTP surface** |
| 3 | Client wallet endpoints (refund destination, rebooking credit) | backend + clients | ⛔ needs #2 | Ring-fenced liability balance per `docs/money-en.md` — never spent on ops |
| 4 | Flip `PAYMENTS_ENABLED=true`; remove free-only gating copy | all three | ⛔ needs #1–3 | One config flip plus UI cleanup in `PaymentsDisabledNotice`, `ServicePicker`, landing copy |
| 5 | Enamad, Taxpayers System registration, commission-agency contract | 👤 | 👤 | Not engineering. Flagged as blocking in `docs/money-fa.md` |

---

## P1 — Provider app completeness

| # | Task | Status | Why here |
|---|---|---|---|
| 6 | **Phase 5 — Bookings detail** | ✅ | Calendar and Home already link to `/bookings/:id`, which renders a placeholder — a visible hole in shipped code |
| 7 | **B6 — agenda endpoint** | ✅ | Removes the 100-row page cap the calendar currently inherits from `useAgenda`'s composed query |
| 8 | Calendar **month view** | ⛔ needs #7 | Building on the current query would silently drop bookings past 100 — worse than not shipping it |
| 9 | **B7 — earnings endpoint** | ✅ | `Reservation.settlementProviderPayableRial` is on no DTO, so "pending, not yet paid out" is unqueryable |
| 10 | **Phase 9 — Earnings screen** | ⛔ needs #9 | A partial build on `/providers/me/payouts` alone would answer only half the DoD question |
| 11 | **Phase 10 — Profile editor + gallery** | ✅ | Public-profile preview, photo upload/delete |
| 12 | **B11 — photo reorder / cover** | ✅ | `sortOrder` is append-only; no way to choose a cover photo |

---

## P2 — Valuable, not urgent

| # | Task | Status |
|---|---|---|
| 13 | B1–B3 — stats endpoints (summary, timeseries, breakdown) | ✅ |
| 14 | Phase 7 — Stats screen, hand-rolled SVG charts | ⛔ needs #13 |
| 15 | B4–B5 — clients endpoints (list, detail) | ✅ |
| 16 | Phase 8 — Clients CRM | ⛔ needs #15 |
| 17 | B8 — notifications endpoints + in-app notification center | ✅ |
| 18 | B10 — username availability check | ✅ small — onboarding currently degrades to format-only validation |
| 19 | Phase 11 — polish, a11y sweep, `providers/docs/e2e-checklist.md` | ✅ |

---

## P3 — Deferred

| # | Task | Status |
|---|---|---|
| 20 | B9 — walk-in / manual booking | 👤 blocked on **open decision #2**: does a walk-in incur the 50,000 fee? A money-model question, not a technical one |
| 21 | Per-booking `.ics` download | ✅ — step 2 of the calendar plan; reliable alarms on a single appointment |
| 22 | Web Push | ✅ — the PWA shell it depended on is **now shipped** (both apps installable, offline shell, update flow). What remains is backend-only: VAPID keys, a `push_subscriptions` table, a `PushProvider` adapter following the SMS adapter pattern, and subscribe/unsubscribe endpoints. Must be VAPID-direct, **not** FCM — same Iran-reachability reasoning that ruled out the Google Calendar API (§8a). Apple's push gateway reachability from Iran is an untested assumption, not a plan input |
| 23 | Admin app (`admin.vaghty.com`) | ✅ — empty directory; backend admin endpoints already exist |
| 24 | Clients app redesign items | `docs/clients-redesign-roadmap.md` |
| 25 | V2–V5 (reviews, waitlist, buffer time, multi-staff, media, shop, blog) | `docs/roadmap-v2..v5` |

---

## Fixed since this list was written

- **`next-available` skipped days.** `firstFitting` returned `notBefore`
  verbatim — an arbitrary wall-clock minute like 15:23 — which the clients
  app's 30-minute grid could not place, so its fallback walked forward up to
  seven days and landed past a slot that was bookable today. The API now snaps
  its answer to `booking.slotGranularityMinutes` (30, anchored to Tehran
  midnight, because Iran's +03:30 offset makes epoch-anchored rounding land on
  the wrong half of every hour). The client's day-walk fallback dropped from 7
  retries to 1, since more than that is the client second-guessing the server.
- **Bodyless POSTs returned 500.** Both fetch wrappers sent
  `content-type: application/json` on every request including bodyless ones;
  Fastify rejects an empty body under that header. Header is now only set when
  a body exists. The backend additionally tolerates an empty JSON body,
  registered with `bodyParser: false` so it does not collide with Nest's own
  parser.
- **Malformed JSON returned 500.** Pre-routing Fastify errors carry a numeric
  `statusCode` rather than being HttpExceptions, so they fell through to the
  unknown branch. `AllExceptionsFilter` now maps 4xx-carrying Fastify errors to
  a proper 400.

---

## Known debt

Found while building; not on any roadmap until now.

- **`isFullPrice` is a lever with no mechanism.** The flag persists, displays,
  and round-trips, but no deposit-amount logic exists anywhere — setting it
  `false` currently changes nothing about what a client is charged. The entity's
  own comment concedes this ("the allocation-amount UI/logic itself is out of
  this pass's scope"). Either build the deposit path or hide the toggle;
  shipping a control that does nothing is worse than shipping neither.
- **Free bookings take no fee and there is no retroactive path to collect one.**
  The stated intent is to bill them once the gateway lands, but nothing records
  an unbilled obligation against those reservations. Adding that marker is cheap
  *now* and expensive after a few hundred free bookings exist. Needs a decision
  before volume, not after.
- `USERNAME_ALREADY_SET` is dead — still in the error catalog and both i18n
  files, thrown nowhere since the set-once rule was removed.
- `clients/docs/roadmap.md` Appendix B (design tokens) is stale relative to the
  shipped `clients/src/styles/theme.css`.
- Backend suite produced one flaky run (`worker process failed to exit
  gracefully`); stable across the three runs after. The teardown warning is
  real and will eventually bite CI.

---

## Recommended next step

**#6**, then **#7 → #8** as a single unit — the agenda endpoint and the month
view are the same piece of work approached from two sides.

If launch timing matters more than dashboard completeness, **P0 jumps the whole
queue**. Everything in P1 and P2 improves a product that currently cannot take
money.
