/**
 * GENERATED FILE — DO NOT EDIT.
 *
 * Produced from the API's OpenAPI document by `yarn openapi` in `api/`.
 * Regenerate after any DTO change; `yarn openapi --check` fails CI when this
 * file no longer matches the live contract.
 *
 * This file exists because hand-written mirrors of the API drifted two
 * generations behind the data model without anything failing — the frontends
 * could not render a deposit because nothing had told them deposits existed.
 * A generated file turns that class of bug into a compile error.
 */

/* eslint-disable */

export interface AddKnownClientsDto {
  clients: KnownClientEntryDto[];
}

export interface AddKnownClientsResponse {
  /** How many entries the request contained. */
  requested: number;
  /**
   * How many were genuinely new. Re-importing an existing number keeps its original registration date, so it is not counted here.
   */
  added: number;
}

export interface AdminDisputeLineItemSummary {
  serviceId: string;
  name: string;
  durationMin: number;
  priceRial: number;
}

export interface AdminDisputeResponse {
  id: string;
  status: 'open' | 'resolved';
  resolution: 'upheld' | 'overturned' | null;
  reason: string;
  resolutionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
  reservationId: string;
  reservationStatus: 'held' | 'confirmed' | 'completed' | 'no_show_client' | 'no_show_provider' | 'cancelled_client' | 'cancelled_provider';
  startTime: string;
  endTime: string;
  totalPriceRial: number;
  lineItems: AdminDisputeLineItemSummary[];
  providerId: string;
  providerDisplayName: string;
  providerUsername: string;
  providerPhone: string;
  clientId: string;
  clientName: string | null;
  clientPhone: string;
  payment: PaymentResponse | null;
}

export interface AdminMetricsResponse {
  from: string;
  to: string;
  bookingsCreated: number;
  completionRatePercent: number;
  noShowRateClientPercent: number;
  noShowRateProviderPercent: number;
  paymentSuccessRatePercent: number;
  /** Point-in-time count of currently-open disputes — not scoped to [from,to). */
  openDisputeCount: number;
  providerCancellations: AdminProviderCancellationCount[];
}

export interface AdminProviderCancellationCount {
  providerId: string;
  count: number;
}

export interface AdminProviderResponse {
  id: string;
  username: string;
  phone: string;
  phoneVerifiedAt: string | null;
  displayName: string;
  category: 'barber' | 'tattoo_artist' | 'makeup_artist' | 'other';
  bio: string | null;
  address: string | null;
  status: 'pending' | 'approved' | 'suspended';
  subscriptionStatus: 'trialing' | 'active' | 'expired' | 'suspended';
  preferredLang: 'en' | 'fa';
  photos: ProviderPhotoResponse[];
  createdAt: string;
}

export interface AdminReservationResponse {
  id: string;
  status: 'held' | 'confirmed' | 'completed' | 'no_show_client' | 'no_show_provider' | 'cancelled_client' | 'cancelled_provider';
  startTime: string;
  endTime: string;
  totalPriceRial: number;
  totalDurationMin: number;
  providerId: string;
  providerDisplayName: string;
  providerUsername: string;
  providerPhone: string;
  clientId: string;
  clientName: string | null;
  clientPhone: string;
  cancelledBy: 'client' | 'provider' | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface AuthTokensResponse {
  /** Short-lived signed JWT for the Authorization header. */
  accessToken: string;
  /** Opaque refresh token; present in the response body only once. */
  refreshToken: string;
}

export interface CalendarFeedResponse {
  /** False until the provider creates a feed. */
  enabled: boolean;
  /** https:// form — for pasting into a desktop calendar or copying. */
  url: string | null;
  /**
   * webcal:// form. Tapping this on a phone opens the calendar app with a subscribe prompt, instead of downloading a file the provider then has to locate.
   */
  webcalUrl: string | null;
}

export interface CancellationPolicySnapshot {
  /**
   * Cancel more than this many hours before the start and the client owes nothing; the guarantee fee is refunded too.
   */
  farHours: number;
  /**
   * Inside this many hours, the entire deposit floor is forfeit. Cancellation is never BLOCKED — the tier decides the price, so a UI must render a priced confirmation rather than a disabled button.
   */
  nearHours: number;
  /**
   * Share of the deposit FLOOR forfeited between the two windows, in basis points. Computed on the floor, never on what the client actually deposited, so choosing to pay more is never punished.
   */
  midPenaltyBp: number;
  /**
   * Hours escrow is held after the appointment before it settles automatically. A dispute opened inside this window cancels the release.
   */
  disputeWindowHours: number;
}

export interface CancellationPreviewResponse {
  /**
   * Which tier applies right now. free: more than farHours out, nothing owed and the guarantee fee returns. partial: between the windows, midPenaltyBp of the floor is forfeit. full: inside nearHours, the whole floor is forfeit.
   */
  tier: 'free' | 'partial' | 'full' | 'no_show';
  /**
   * Hours until the appointment starts, for rendering "you have N hours left at this price". Negative once the start time has passed.
   */
  hoursUntilStart: number;
  /**
   * Hours until the tier changes for the worse, or null when already in the final tier. The honest way to show urgency without inventing it.
   */
  hoursUntilNextTier: number | null;
  /** Forfeited to the provider, in Rial. */
  penaltyRial: number;
  /** Returned to the client's wallet out of escrow, in Rial. */
  refundRial: number;
  /**
   * How much «ضمانت نوبت» comes back, in Rial. Non-zero only in the free tier — the fee is a guarantee, and breaking the appointment consumes it unless enough notice was given for the slot to be resold.
   */
  guaranteeFeeRefundRial: number;
  /**
   * What is actually held in escrow for this booking right now, read from the ledger. Includes a remainder already paid online.
   */
  escrowedRial: number;
  /**
   * Whether cancelling is possible at all. False only for a reservation in a terminal state — never because the appointment is close.
   */
  cancellable: boolean;
}

export interface ClientReservationResponse {
  id: string;
  status: 'held' | 'confirmed' | 'completed' | 'no_show_client' | 'no_show_provider' | 'cancelled_client' | 'cancelled_provider';
  startTime: string;
  endTime: string;
  totalPriceRial: number;
  totalDurationMin: number;
  providerDisplayName: string;
  providerUsername: string;
  providerAddress: string | null;
  /**
   * Present only once the reservation is confirmed or later — never for a held or cancelled booking.
   */
  providerPhone?: string;
}

export interface ClientResponse {
  id: string;
  phone: string;
  /** Optional display name; null until the client sets one. */
  name: string | null;
  /** Drives SMS language for this client. Independent of HTTP Accept-Language. */
  preferredLang: 'en' | 'fa';
  createdAt: string;
}

export interface ConfirmReservationResponse {
  redirectUrl: string;
}

export interface CreateDeeplinkDto {
  /** What the provider calls this link, for their own reporting. */
  label?: string;
}

export interface CreateExceptionDto {
  date: string;
  type: 'day_off' | 'custom_block';
  startTime?: string;
  endTime?: string;
  note?: string;
}

export interface CreateExceptionResponse {
  exception: ExceptionResponse;
  warnings: ScheduleWarning[];
}

export interface CreateReservationDto {
  providerUsername: string;
  /** One or more service ids to book together; durations/prices are summed. */
  serviceIds: string[];
  startTime: string;
  /**
   * Deposit the client chooses to pay now, in Rial. Must be between the service's effective deposit floor and its full price. Omit to pay exactly the floor — the minimum the provider will accept.
   */
  depositRial?: number;
  /**
   * The provider's own deeplink token, when the client arrived through one. Bookings that carry a valid token never attract commission.
   */
  deeplinkToken?: string;
}

export interface CreateReservationResponse {
  id: string;
  status: 'held' | 'confirmed' | 'completed' | 'no_show_client' | 'no_show_provider' | 'cancelled_client' | 'cancelled_provider';
  /** When the hold auto-releases if unpaid. */
  expiresAt: string | null;
  totalPriceRial: number;
  totalDurationMin: number;
  money: ReservationMoneyResponse;
}

export interface CreateServiceDto {
  name: string;
  durationMin: number;
  /**
   * Always Rial, never Toman. 0 is valid and means a free service (a consultation, a touch-up included with another booking) — the no-show guarantee still applies via the platform fee.
   */
  priceRial: number;
  /**
   * true: client prepays the full price. false: deposit only, remainder settled at the visit.
   */
  isFullPrice?: boolean;
}

export interface DayAvailabilityResponse {
  date: string;
  open: UtcIntervalResponse[];
  busy: UtcIntervalResponse[];
  free: UtcIntervalResponse[];
}

export interface DeeplinkResponse {
  id: string;
  token: string;
  label: string | null;
  clickCount: number;
  revokedAt: string | null;
  /** The shareable URL. Bookings arriving through it never attract commission. */
  url: string;
}

export interface DisputeReservationDto {
  reason: string;
}

export interface DisputeResponse {
  id: string;
  reservationId: string;
  status: 'open' | 'resolved';
  reason: string;
  createdAt: string;
}

export interface ExceptionResponse {
  id: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  type: 'day_off' | 'custom_block';
  note: string | null;
}

export interface KnownClientEntryDto {
  phone: string;
  label?: string;
}

export interface KnownClientResponse {
  id: string;
  phone: string;
  label: string | null;
  /** Only suppresses commission for bookings made AFTER this moment. */
  registeredAt: string;
}

export interface NextAvailableResponse {
  startTime: string | null;
}

export interface OtpRequestResponse {
  /** Seconds until the code expires. */
  expiresInSeconds: number;
}

export interface Paginated {
  /** Items on the current page. */
  items: unknown[][];
  /** Total number of items across all pages. */
  total: number;
  /** Current 1-based page number. */
  page: number;
  /** Items per page used for this response. */
  limit: number;
}

export interface PaymentResponse {
  id: string;
  reservationId: string;
  gateway: 'zarinpal' | 'idpay' | 'zibal' | 'vandar';
  amountRial: number;
  status: 'pending' | 'succeeded' | 'failed' | 'refunded';
  gatewayReference: string;
  gatewayVerificationRef: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

export interface PayoutAccountResponse {
  iban: string;
  /** Whom the bank says the account belongs to. */
  ownerName: string | null;
  bankName: string | null;
  /** No payout can be made until this is set. */
  verifiedAt: string | null;
  /** Why the last check failed, if it did. */
  verificationError: string | null;
}

export interface PayoutLineItemResponse {
  reservationId: string;
  amountRial: number;
  /**
   * Present only once the reservation relation is loaded (currently: the admin preview endpoint).
   */
  reservationEndTime?: string;
}

export interface PayoutPeriodDto {
  periodStart: string;
  periodEnd: string;
}

export interface PayoutResponse {
  id: string;
  providerId: string;
  periodStart: string;
  periodEnd: string;
  totalAmountRial: number;
  status: 'pending' | 'paid';
  paidAt: string | null;
  lineItems: PayoutLineItemResponse[];
}

export interface PlatformSettingItemResponse {
  key: 'guarantee_fee_rate_bp' | 'guarantee_fee_cap_rial' | 'commission_rate_bp' | 'min_deposit_floor_bp' | 'cancel_far_hours' | 'cancel_near_hours' | 'cancel_mid_penalty_bp' | 'dispute_window_hours' | 'instant_settlement_fee_bp' | 'provider_compensation_rate_bp' | 'no_show_window_days' | 'no_show_strikes_to_max_floor';
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  unit: string;
  description: string;
}

export interface PlatformSettingResponse {
  id: string;
  key: 'guarantee_fee_rate_bp' | 'guarantee_fee_cap_rial' | 'commission_rate_bp' | 'min_deposit_floor_bp' | 'cancel_far_hours' | 'cancel_near_hours' | 'cancel_mid_penalty_bp' | 'dispute_window_hours' | 'instant_settlement_fee_bp' | 'provider_compensation_rate_bp' | 'no_show_window_days' | 'no_show_strikes_to_max_floor';
  value: number;
  /** How to read `value`: basis points, Rial, hours, days, or a count. */
  unit: string;
  /** Null for seeded defaults. */
  createdByAdminId: string | null;
  note: string | null;
  createdAt: string;
}

export interface PlatformSettingsSnapshotResponse {
  settings: PlatformSettingItemResponse[];
}

export interface ProviderPhotoResponse {
  id: string;
  url: string;
  sortOrder: number;
}

export interface ProviderReservationMoneyResponse {
  /** Full service price in Rial — the sum of the line items. */
  totalPriceRial: number;
  /**
   * The effective deposit floor for this booking, in basis points, snapshotted at hold time. Already accounts for the platform minimum, the service's own floor, and the client's credibility tier.
   */
  depositFloorBp: number;
  /** What the client chose to deposit, in Rial. */
  depositRial: number;
  /**
   * «ضمانت نوبت» in Rial. Always rendered as its own labelled line, never folded into a service price.
   */
  guaranteeFeeRial: number;
  /**
   * depositRial + guaranteeFeeRial — the amount actually charged at checkout. This is NOT totalPriceRial, and a booking UI that shows the service price as the payable amount is wrong.
   */
  payableNowRial: number;
  /** Still owed at the salon: totalPriceRial − depositRial. */
  remainderRial: number;
  /** Whether the remainder is due, requested, paid, or waived. */
  remainderStatus: 'not_due' | 'pending' | 'paid_online' | 'settled_offline' | 'waived';
  cancellationPolicy: CancellationPolicySnapshot;
  /**
   * Whether Vaghty takes commission on this booking. True only for a client's FIRST booking with this provider AND only when Vaghty sourced them — a provider-registered known client or a 0% deeplink booking is always false.
   */
  commissionApplies: boolean;
  /**
   * Commission rate in basis points, snapshotted at hold time. Zero when commissionApplies is false.
   */
  commissionRateBp: number;
  /**
   * The provider's settled share in Rial. Null until settlement runs — which is what "pending, not yet paid out" means on the earnings screen.
   */
  settlementProviderPayableRial?: number | null;
  /** The platform's take at settlement in Rial. Null until settlement runs. */
  settlementPlatformFeeRial?: number | null;
  /** When escrow was released and the books were closed. */
  settlementSettledAt?: string | null;
}

export interface ProviderReservationResponse {
  id: string;
  status: 'held' | 'confirmed' | 'completed' | 'no_show_client' | 'no_show_provider' | 'cancelled_client' | 'cancelled_provider';
  startTime: string;
  endTime: string;
  totalPriceRial: number;
  totalDurationMin: number;
  clientName: string | null;
  /**
   * Present only once the reservation is confirmed or later — never for a held or cancelled booking.
   */
  clientPhone?: string;
}

export interface ProviderResponse {
  id: string;
  username: string;
  phone: string;
  phoneVerifiedAt: string | null;
  displayName: string;
  category: 'barber' | 'tattoo_artist' | 'makeup_artist' | 'other';
  bio: string | null;
  address: string | null;
  status: 'pending' | 'approved' | 'suspended';
  subscriptionStatus: 'trialing' | 'active' | 'expired' | 'suspended';
  preferredLang: 'en' | 'fa';
  /**
   * True once the provider has at least one active service AND at least one working-hours row — the two things that make a profile actually bookable.
   */
  profileComplete: boolean;
  photos: ProviderPhotoResponse[];
  createdAt: string;
}

export interface PublicConfigResponse {
  /**
   * When false, only zero-price services can be booked; anything with a total above zero is refused with PAYMENTS_DISABLED.
   */
  paymentsEnabled: boolean;
  /**
   * The unit every *Rial field on every endpoint is denominated in. Stated explicitly so a client never has to infer it — the ÷10 to Toman is a presentation concern that belongs in one place per app.
   */
  currency: string;
  /**
   * Absolute platform minimum deposit, in basis points (3000 = 30%). A provider's per-service floor may be higher, never lower.
   */
  minDepositFloorBp: number;
  /**
   * «ضمانت نوبت» — the client guarantee fee, in basis points of the service price (300 = 3%). Always rendered as its own labelled line, never folded into a service price.
   */
  guaranteeFeeRateBp: number;
  /**
   * Hard cap on the guarantee fee for a single booking, in Rial. Below roughly 3.33M Toman of service the rate applies untouched; above it, this bites.
   */
  guaranteeFeeCapRial: number;
  /**
   * Cancel more than this many hours before the start and the client owes nothing; the guarantee fee is refunded too.
   */
  cancelFarHours: number;
  /**
   * Inside this many hours, the entire deposit floor is forfeit. Note that cancellation is never BLOCKED — the tier decides the price. A UI must render a priced confirmation, not a disabled button.
   */
  cancelNearHours: number;
  /**
   * Share of the deposit FLOOR forfeited between the two windows, in basis points (5000 = 50%). Computed on the floor, never on what the client actually deposited, so paying more is never punished.
   */
  cancelMidPenaltyBp: number;
  /**
   * Hours escrow is held after the appointment before it settles automatically. A dispute opened inside this window cancels the release.
   */
  disputeWindowHours: number;
  /**
   * DEPRECATED — the Generation-2 flat platform fee, which no longer exists. Always 0. Retained for one release so a stale cached frontend bundle still parses this response; read guaranteeFeeRateBp instead. Remove once both apps have shipped a build that no longer reads it.
   */
  bookingFeeRial: number;
}

export interface PublicPhotoResponse {
  id: string;
  url: string;
  sortOrder: number;
}

export interface PublicProviderResponse {
  username: string;
  displayName: string;
  category: 'barber' | 'tattoo_artist' | 'makeup_artist' | 'other';
  bio: string | null;
  address: string | null;
  photos: PublicPhotoResponse[];
  services: PublicServiceResponse[];
}

export interface PublicServiceResponse {
  id: string;
  name: string;
  durationMin: number;
  /** Always Rial, never Toman. */
  priceRial: number;
  /**
   * This service's own deposit floor in basis points (3000 = 30%). The EFFECTIVE floor for a given booking may be higher — the platform minimum and the client's credibility tier both raise it — so this is the number to render as "pay from N%" on the profile, not the number to charge. Call /quote for the authoritative amount.
   */
  depositFloorBp: number;
}

export interface PutWorkingHoursDto {
  ranges: WorkingHoursRangeDto[];
}

export interface PutWorkingHoursResponse {
  workingHours: WorkingHoursDayResponse[];
  warnings: ScheduleWarning[];
}

export interface QuoteResponse {
  /** Sum of the requested services, in Rial. */
  totalPriceRial: number;
  /** Sum of the requested service durations, in minutes. */
  totalDurationMin: number;
  /**
   * The effective floor as a rate, in basis points. Blended across the basket when services carry different floors.
   */
  depositFloorBp: number;
  /**
   * The least the client may deposit, in Rial. Omitting depositRial on the hold pays exactly this.
   */
  minDepositRial: number;
  /**
   * The most the client may deposit — the full service price. Nobody may prepay more than the service costs.
   */
  maxDepositRial: number;
  /**
   * The deposit this quote is priced at: the requested amount clamped into [minDepositRial, maxDepositRial], or the floor when none was requested.
   */
  depositRial: number;
  /**
   * True when the requested depositRial fell outside the band and was clamped. Lets a slider show why it snapped instead of silently moving.
   */
  depositClamped: boolean;
  /**
   * «ضمانت نوبت» in Rial — a share of the SERVICE price, not of the deposit, so two clients booking the same haircut owe the same guarantee whether one pays 30% and the other 100%. Zero on a free booking. Always its own labelled line.
   */
  guaranteeFeeRial: number;
  /** depositRial + guaranteeFeeRial — what the gateway will actually charge. */
  payableNowRial: number;
  /** Owed at the salon: totalPriceRial − depositRial. */
  remainderRial: number;
  /**
   * Which rule set the floor, so a UI can say "this salon asks for 50%" rather than only showing a number.
   */
  floorReason: 'service' | 'platform';
  /**
   * True when the basket totals zero. Free bookings take no deposit and no guarantee fee, and confirm without a gateway round-trip.
   */
  isFree: boolean;
}

export interface RecordOutcomeDto {
  outcome: 'completed' | 'no_show_client';
}

export interface RefreshTokenDto {
  /** The raw refresh token issued at OTP verification. */
  refreshToken: string;
}

export interface RefundPaymentDto {
  /**
   * Amount in Rial. Omit to refund everything still refundable on this payment.
   */
  amountRial?: number;
  /** Why, for the audit trail. */
  reason?: string;
}

export interface RegisterPayoutAccountDto {
  iban: string;
  /**
   * Checked against the account holder. Strongly recommended: without it only the IBAN’s existence is confirmed, not whose it is.
   */
  nationalCode?: string;
}

export interface RequestOtpDto {
  /** Iranian mobile number. */
  phone: string;
  role: 'client' | 'provider' | 'admin';
}

export interface RescheduleReservationDto {
  newStartTime: string;
}

export interface ReservationDetailResponse {
  id: string;
  status: 'held' | 'confirmed' | 'completed' | 'no_show_client' | 'no_show_provider' | 'cancelled_client' | 'cancelled_provider';
  startTime: string;
  endTime: string;
  totalPriceRial: number;
  totalDurationMin: number;
  providerId: string;
  providerDisplayName: string;
  providerUsername: string;
  providerAddress: string | null;
  /** Present only once the reservation is confirmed or later. */
  providerPhone?: string;
  clientId: string;
  clientName: string | null;
  /** Present only once the reservation is confirmed or later. */
  clientPhone?: string;
  lineItems: ReservationLineItemSummary[];
  /**
   * The client sees ReservationMoneyResponse. The provider and admin see ProviderReservationMoneyResponse, which adds commission and settlement.
   */
  money: ReservationMoneyResponse | ProviderReservationMoneyResponse;
}

export interface ReservationLineItemSummary {
  serviceId: string;
  name: string;
  durationMin: number;
  priceRial: number;
}

export interface ReservationMoneyResponse {
  /** Full service price in Rial — the sum of the line items. */
  totalPriceRial: number;
  /**
   * The effective deposit floor for this booking, in basis points, snapshotted at hold time. Already accounts for the platform minimum, the service's own floor, and the client's credibility tier.
   */
  depositFloorBp: number;
  /** What the client chose to deposit, in Rial. */
  depositRial: number;
  /**
   * «ضمانت نوبت» in Rial. Always rendered as its own labelled line, never folded into a service price.
   */
  guaranteeFeeRial: number;
  /**
   * depositRial + guaranteeFeeRial — the amount actually charged at checkout. This is NOT totalPriceRial, and a booking UI that shows the service price as the payable amount is wrong.
   */
  payableNowRial: number;
  /** Still owed at the salon: totalPriceRial − depositRial. */
  remainderRial: number;
  /** Whether the remainder is due, requested, paid, or waived. */
  remainderStatus: 'not_due' | 'pending' | 'paid_online' | 'settled_offline' | 'waived';
  cancellationPolicy: CancellationPolicySnapshot;
}

export interface ResolveDisputeDto {
  resolution: 'upheld' | 'overturned';
  note?: string;
}

export interface ScheduleWarning {
  reservationId: string;
  startTime: string;
}

export interface ServiceResponse {
  id: string;
  name: string;
  durationMin: number;
  /** Always Rial, never Toman. */
  priceRial: number;
  /** False for a soft-deactivated service; the row is never hard-deleted. */
  active: boolean;
  /**
   * true: client prepays the full price. false: deposit only, remainder settled at the visit.
   */
  isFullPrice: boolean;
}

export interface SetPlatformSettingDto {
  key: 'guarantee_fee_rate_bp' | 'guarantee_fee_cap_rial' | 'commission_rate_bp' | 'min_deposit_floor_bp' | 'cancel_far_hours' | 'cancel_near_hours' | 'cancel_mid_penalty_bp' | 'dispute_window_hours' | 'instant_settlement_fee_bp' | 'provider_compensation_rate_bp' | 'no_show_window_days' | 'no_show_strikes_to_max_floor';
  /**
   * Interpreted per the key’s unit — basis points, Rial, hours, days, or a count.
   */
  value: number;
  /** Why the change was made. */
  note?: string;
}

export interface SetUsernameDto {
  username: string;
}

export interface SettlementRequestResponse {
  id: string;
  reservationId: string;
  /** The outstanding balance, in Rial. */
  amountRial: number;
  status: 'pending' | 'paid' | 'expired' | 'cancelled';
  /**
   * After this, the link stops working — a pay link left live for days becomes a surprise charge.
   */
  expiresAt: string;
}

export interface SubscribeDto {
  planCode: 'free' | 'pro' | 'chain';
}

export interface UpdateClientDto {
  name?: string;
  preferredLang?: 'en' | 'fa';
}

export interface UpdateProviderDto {
  displayName?: string;
  category?: 'barber' | 'tattoo_artist' | 'makeup_artist' | 'other';
  bio?: string;
  address?: string;
  preferredLang?: 'en' | 'fa';
}

export interface UpdateServiceDto {
  name?: string;
  durationMin?: number;
  priceRial?: number;
  /**
   * true: client prepays the full price. false: deposit only, remainder settled at the visit.
   */
  isFullPrice?: boolean;
}

export interface UtcIntervalResponse {
  start: string;
  end: string;
}

export interface VerifyOtpDto {
  /** Iranian mobile number. */
  phone: string;
  role: 'client' | 'provider' | 'admin';
  /** The numeric OTP code. */
  code: string;
}

export interface VerifyOtpResponse {
  /** Short-lived signed JWT for the Authorization header. */
  accessToken: string;
  /** Opaque refresh token; present in the response body only once. */
  refreshToken: string;
  /** False while a provider still needs onboarding; always true otherwise. */
  profileComplete: boolean;
  role: 'client' | 'provider' | 'admin';
}

export interface WalletBalanceResponse {
  /** Spendable balance in Rial. */
  balanceRial: number;
  /**
   * Whether this balance may go below zero. True only for providers, who can carry a genuine debt after a compensation charge.
   */
  canGoNegative: boolean;
}

export interface WalletEntryResponse {
  id: string;
  /** Signed change to the balance in Rial: positive credited, negative spent. */
  amountRial: number;
  /** What caused the movement. */
  reason: string;
  reservationId: string | null;
  occurredAt: string;
}

export interface WorkingHoursDayResponse {
  /** 0 = Sunday .. 6 = Saturday. */
  dayOfWeek: number;
  ranges: WorkingHoursRangeItem[];
}

export interface WorkingHoursRangeDto {
  /** 0 = Sunday .. 6 = Saturday. */
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface WorkingHoursRangeItem {
  id: string;
  startTime: string;
  endTime: string;
}
