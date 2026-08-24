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
 * 3. **Query-parameter bags for endpoints the server does not describe as
 *    schemas** — `ListClientsQuery`, `TimeseriesQuery` and friends.
 *
 * There is no longer a "not yet on the server" section. B1–B5 and B8 shipped
 * on Day 4, and the hand-written proposals that stood in for them were
 * deleted rather than corrected — the instruction that block carried. Anything
 * that mirrors a response body by hand is a bug waiting for the next DTO
 * change.
 */

import type {
  AgendaResponse as GeneratedAgenda,
  AuthTokensResponse,
  CalendarFeedResponse,
  CreateExceptionDto,
  DeeplinkResponse,
  KnownClientResponse,
  NotificationResponse,
  ProviderClientDetailResponse,
  ProviderClientResponse,
  StatsBreakdownResponse,
  StatsSummaryResponse,
  StatsTimeseriesPointResponse,
  StatsTimeseriesResponse,
  TopServiceResponse,
  CreateServiceDto,
  ExceptionResponse,
  PayoutLineItemResponse,
  PayoutResponse,
  ProviderReservationResponse,
  ProviderResponse,
  PublicProviderResponse,
  SubscriptionResponse,
  SubscriptionPlanResponse,
  SubscriptionPlansResponse,
  SubscribeResponse,
  CreditBalancesResponse,
  PublicConfigResponse,
  PutWorkingHoursDto,
  CreateWalkInDto,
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
  AddKnownClientsResponse,
  AgendaResponse,
  AuthTokensResponse,
  CalendarFeedResponse,
  CancellationPolicySnapshot,
  CreateExceptionResponse,
  CreateReservationResponse,
  DeeplinkResponse,
  EarningsResponse,
  KnownClientEntryDto,
  KnownClientResponse,
  MarkNotificationsReadDto,
  MarkReadResponse,
  NotificationResponse,
  ExceptionResponse,
  OtpRequestResponse,
  PayoutAccountResponse,
  PayoutResponse,
  ProviderPhotoResponse,
  ProviderReservationMoneyResponse,
  ProviderReservationResponse,
  ProviderClientDetailResponse,
  ProviderClientResponse,
  ProviderResponse,
  PublicConfigResponse,
  PutWorkingHoursResponse,
  RegisterPayoutAccountDto,
  ReservationDetailResponse,
  ReservationMoneyResponse,
  ScheduleWarning,
  ServiceResponse,
  SettlementRequestResponse,
  StatsBreakdownResponse,
  StatsSummaryResponse,
  StatsTimeseriesPointResponse,
  StatsTimeseriesResponse,
  TopServiceResponse,
  UnreadCountResponse,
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
/** The provider's own page as a stranger receives it — the D8-T06 preview. */
export type PublicProvider = PublicProviderResponse;
export type Subscription = SubscriptionResponse;
export type SubscriptionPlan = SubscriptionPlanResponse;
export type SubscriptionPlans = SubscriptionPlansResponse;
export type SubscribeResult = SubscribeResponse;
export type CreditBalances = CreditBalancesResponse;
export type SubscriptionPlanCode = SubscriptionPlanResponse['code'];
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

// ── Aliases for the Day-4 endpoints ───────────────────────────────────────
//
// These names used to be hand-written proposals in a "NOT YET ON THE SERVER"
// block at the bottom of this file, because B1–B5 and B8 did not exist. They
// shipped on Day 4, so the block is DELETED rather than edited — the standing
// instruction it carried. Every shape below is now the server's own, and a
// DTO change is a compile error here instead of a blank space in the UI.
//
// The proposals were close but not equal, and the differences are exactly the
// kind that survive review when a type merely "looks right": the frontend
// proposed `revenueRial`, the server distinguishes `grossRevenueRial` (what
// the client was charged) from `netEarnedRial` (what the provider keeps); the
// proposal expressed rates as percentages, the server uses basis points
// throughout; and the proposed 7×24 `hourHeatmap` is really a densified
// 24-bucket histogram. Rendering the proposal's shape would have shown a
// provider their gross takings labelled as earnings.

export type StatsSummary = StatsSummaryResponse;
export type StatsTimeseries = StatsTimeseriesResponse;
export type StatsTimeseriesPoint = StatsTimeseriesPointResponse;
export type StatsBreakdown = StatsBreakdownResponse;
export type TopService = TopServiceResponse;
export type ProviderClient = ProviderClientResponse;
export type ProviderClientDetail = ProviderClientDetailResponse;
export type ProviderNotification = NotificationResponse;
export type CreateWalkInPayload = CreateWalkInDto;

export type NotificationTemplate = NotificationResponse['template'];
export type KnownClient = KnownClientResponse;
export type Deeplink = DeeplinkResponse;
export type CredibilityTier = ProviderClientDetailResponse['credibilityTier'];

export interface StatsRangeQuery {
  from?: string;
  to?: string;
}

export interface TimeseriesQuery extends StatsRangeQuery {
  bucket?: StatsTimeseriesResponse['bucket'];
}

export interface ListClientsQuery {
  page?: number;
  limit?: number;
  q?: string;
  sort?: 'recent' | 'visits' | 'value' | 'name';
}
