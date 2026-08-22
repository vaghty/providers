/**
 * The API contract, as this app names it.
 *
 * ── WHAT CHANGED, AND WHY IT MATTERS ──────────────────────────────────────
 *
 * This file used to be a hand-written mirror of the backend DTOs, and it
 * drifted two generations behind the data model without anything failing.
 * `PlatformConfig` here listed two fields; the real response has ten.
 * `ReservationDetail` carried a `bookingFeeRial` comment describing "the
 * 50,000 Toman platform fee" — a Generation-2 concept that no longer exists
 * and is now permanently zero — while saying nothing about the deposit,
 * guarantee fee, remainder, commission or settlement that had been on every
 * reservation row for weeks. The dashboard could not show a provider what
 * they had earned on a booking because nothing had told it those fields
 * existed.
 *
 * It is now a **thin alias layer over `generated.ts`**, produced from the
 * API's own OpenAPI document by `yarn openapi` in `api/` and verified in CI by
 * `yarn openapi --check`. A DTO change is a compile error here rather than a
 * blank space in the UI.
 *
 * ── WHAT IS STILL ALLOWED TO LIVE HERE ────────────────────────────────────
 *
 * 1. **Aliases** giving a server name this app's shorter name — `Provider` for
 *    `ProviderResponse`. An alias cannot drift.
 * 2. **Query-parameter bags**, which the server does not describe as schemas.
 * 3. **Endpoints that do not exist yet.** The stats (B1–B3), CRM (B4/B5) and
 *    notifications (B8) shapes are the frontend's proposal for contracts the
 *    backend has not shipped. They are grouped at the bottom under a marker
 *    comment and must be deleted — not edited — the moment the real DTOs land
 *    in `generated.ts`.
 *
 * Anything else that mirrors a response body by hand is a bug waiting for the
 * next DTO change.
 */

import type {
  AgendaResponse as GeneratedAgenda,
  AuthTokensResponse,
  CalendarFeedResponse,
  CreateExceptionDto,
  CreateServiceDto,
  ExceptionResponse,
  PayoutLineItemResponse,
  PayoutResponse,
  ProviderReservationResponse,
  ProviderResponse,
  PublicConfigResponse,
  PutWorkingHoursDto,
  ReservationDetailResponse,
  ReservationLineItemSummary,
  ServiceResponse,
  UpdateProviderDto,
  UpdateServiceDto,
  WorkingHoursDayResponse,
  WorkingHoursRangeItem,
} from '@/api/generated';

// ── Re-exported verbatim ───────────────────────────────────────────────────

export type {
  AgendaResponse,
  AuthTokensResponse,
  CalendarFeedResponse,
  CancellationPolicySnapshot,
  CreateExceptionResponse,
  EarningsResponse,
  ExceptionResponse,
  OtpRequestResponse,
  PayoutAccountResponse,
  PayoutResponse,
  ProviderPhotoResponse,
  ProviderReservationMoneyResponse,
  ProviderReservationResponse,
  ProviderResponse,
  PublicConfigResponse,
  PutWorkingHoursResponse,
  RegisterPayoutAccountDto,
  ReservationDetailResponse,
  ReservationMoneyResponse,
  ScheduleWarning,
  ServiceResponse,
  SettlementRequestResponse,
  UsernameAvailabilityResponse,
  WalletBalanceResponse,
  WalletEntryResponse,
  WorkingHoursDayResponse,
} from '@/api/generated';

// ── Aliases: this app's vocabulary for a server shape ──────────────────────

export type PlatformConfig = PublicConfigResponse;
export type CalendarFeed = CalendarFeedResponse;
export type AuthTokens = AuthTokensResponse;
export type Provider = ProviderResponse;
export type UpdateProviderPayload = UpdateProviderDto;
export type Service = ServiceResponse;
export type CreateServicePayload = CreateServiceDto;
export type UpdateServicePayload = UpdateServiceDto;
export type WorkingHoursRange = WorkingHoursRangeItem;
export type WorkingHoursDay = WorkingHoursDayResponse;
export type PutWorkingHoursPayload = PutWorkingHoursDto;
export type ScheduleException = ExceptionResponse;
export type CreateExceptionPayload = CreateExceptionDto;
export type ProviderReservation = ProviderReservationResponse;
export type ReservationLineItem = ReservationLineItemSummary;
export type ReservationDetail = ReservationDetailResponse;
export type Payout = PayoutResponse;
export type PayoutLineItem = PayoutLineItemResponse;
export type ProviderPhoto = ProviderResponse['photos'][number];

/**
 * Derived from the response rather than restated, so adding a value on the
 * server is a compile error at every exhaustive switch in this app instead of
 * a value that silently falls through to a default.
 */
export type ProviderStatus = ProviderResponse['status'];
export type ProviderCategory = NonNullable<ProviderResponse['category']>;
export type Language = ProviderResponse['preferredLang'];
export type ReservationStatus = ProviderReservationResponse['status'];
export type ExceptionType = ExceptionResponse['type'];
export type ReservationOutcome = 'completed' | 'no_show_client';
export type AgendaReservation = GeneratedAgenda['reservations'][number];

// ── Shapes the server does not describe ────────────────────────────────────

/**
 * The pagination envelope.
 *
 * Restated because the OpenAPI codegen flattens the server's generic into
 * `items: unknown[][]`, which would erase the element type at every call site.
 * The scalar fields are asserted against the generated schema in
 * `types.test.ts`, so a change to the envelope still fails the build.
 */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface ListReservationsQuery {
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
  status?: ReservationStatus;
}

// ═══════════════════════════════════════════════════════════════════════════
// NOT YET ON THE SERVER
//
// Everything below describes an endpoint the backend has not shipped. These
// are the frontend's proposed contracts, kept here so the screens that consume
// them can be built and typed against something.
//
// 🔴 When the real DTO lands in `generated.ts`, DELETE the block below and add
// the name to the re-export list above. Do NOT edit these to match — editing
// is how this whole file drifted two generations in the first place, and a
// hand-written type that merely resembles the server's is worse than one that
// obviously does not, because it looks trustworthy.
// ═══════════════════════════════════════════════════════════════════════════

/* -------------------------- stats (B1–B3) ---------------------------- */

export interface StatsSummary {
  revenueRial: number;
  bookingCount: number;
  completedCount: number;
  noShowCount: number;
  cancelledCount: number;
  newClientCount: number;
  repeatClientCount: number;
  averageTicketRial: number;
  /** Percentage change against the immediately preceding window of equal
   *  length. Null when there is no comparable prior period. */
  revenueDeltaPercent: number | null;
  bookingDeltaPercent: number | null;
}

export interface TimeseriesPoint {
  /** Gregorian YYYY-MM-DD, Tehran. Bucket start. */
  date: string;
  revenueRial: number;
  bookingCount: number;
}

export interface StatsBreakdown {
  topServices: {
    serviceId: string;
    name: string;
    bookingCount: number;
    revenueRial: number;
  }[];
  /** 7 × 24 occupancy counts, indexed [dayOfWeek][hour]. */
  hourHeatmap: number[][];
  noShowRatePercent: number;
  repeatClientRatePercent: number;
}

/* --------------------------- clients (B4/B5) -------------------------- */

export interface ProviderClient {
  id: string;
  name: string | null;
  phone: string | null;
  visitCount: number;
  noShowCount: number;
  totalSpentRial: number;
  firstVisitAt: string | null;
  lastVisitAt: string | null;
}

export interface ProviderClientDetail extends ProviderClient {
  reservations: ProviderReservation[];
  note: string | null;
}

/* ------------------------ notifications (B8) -------------------------- */

export interface ProviderNotification {
  id: string;
  template: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
  /** Deep-link target, e.g. a reservation id. */
  reservationId?: string | null;
}
