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

export interface AdminClientResponse {
  id: string;
  phone: string;
  name: string | null;
  /**
   * Null means this row was created by a provider recording a walk-in — we have never verified that we can reach this number.
   */
  phoneVerifiedAt: string | null;
  preferredLang: 'en' | 'fa';
  marketingConsent: boolean;
  referredById: string | null;
  createdAt: string;
}

export interface AdminCredibilityResponse {
  clientId: string;
  tier: 'new' | 'good' | 'watch' | 'restricted' | 'suspended';
  /** No-shows inside the rolling window. */
  noShowCount: number;
  lateCancelCount: number;
  completedCount: number;
  /**
   * The deposit floor this client carries everywhere, in basis points. Zero means no personal minimum — the service and platform floors still apply on top.
   */
  effectiveMinDepositBp: number;
  lastRecalculatedAt: string | null;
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

export interface AdminPaymentResponse {
  id: string;
  reservationId: string;
  /**
   * Deposit or remainder. A booking legitimately has one of each, so this is what tells two rows for the same reservation apart.
   */
  purpose: 'deposit' | 'remainder';
  gateway: 'zarinpal' | 'idpay' | 'zibal' | 'vandar';
  /** Captured amount, in Rial. */
  amountRial: number;
  status: 'pending' | 'succeeded' | 'failed' | 'refunded';
  gatewayReference: string;
  gatewayVerificationRef: string | null;
  verifiedAt: string | null;
  createdAt: string;
  /**
   * Everything already sent back to the card against this payment, in Rial, excluding failed attempts. Zero for nearly every row.
   */
  refundedRial: number;
  /**
   * The most a further refund may take, in Rial — the server’s own ceiling, not a subtraction for the UI to repeat. Zero on a payment that never succeeded, which is a refusal rather than a rounding: there is nothing to send back from money that never landed.
   */
  refundableRial: number;
  clientName: string | null;
  clientPhone: string;
  clientId: string;
  providerDisplayName: string;
  providerUsername: string;
  /**
   * The appointment this paid for. A payment’s own createdAt is when the card was charged; this is the thing the client will name on the phone.
   */
  startTime: string;
}

export interface AdminPayoutResponse {
  id: string;
  providerId: string;
  periodStart: string;
  periodEnd: string;
  totalAmountRial: number;
  status: 'pending' | 'paid';
  paidAt: string | null;
  lineItems: PayoutLineItemResponse[];
  /**
   * The business being paid. An operator holding a bank screen cannot act on a UUID.
   */
  providerDisplayName: string;
  /** E.164, for the call that follows a query. */
  providerPhone: string;
  /**
   * Current provider wallet balance. Negative means money is owed TO the platform — the state that blocks a payout.
   */
  providerWalletBalanceRial: number;
  /**
   * Why this payout must not be sent, or null when it may be. Server-decided, and the same vocabulary the provider sees on their own earnings screen.
   */
  payoutBlockedReason: 'no_account' | 'account_unverified' | 'negative_balance' | null | null;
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

export interface AgendaResponse {
  /** Echo of the requested lower bound. */
  from: string;
  /** Echo of the requested upper bound. */
  to: string;
  reservations: ProviderReservationResponse[];
  /** Always 7 entries, dayOfWeek 0..6 — the weekly template. */
  workingHours: WorkingHoursDayResponse[];
  /** Only the overrides that fall inside the requested range. */
  exceptions: ExceptionResponse[];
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
  /**
   * The same money block the detail endpoint returns. Present on the LIST because the list is where a client actually reads their bookings, and without it the only figure available is totalPriceRial — the full salon price, which on a 30% deposit is roughly three times what was charged. A client reading their own history should not have to open each row to find out what they paid and what they still owe. The alternative was the clients app fetching the detail endpoint once per row, which is an N+1 across a paginated list.
   */
  money: ReservationMoneyResponse;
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

export interface CreateLeadDto {
  name: string;
  /** Iranian mobile number. */
  phone: string;
  topic: 'investment' | 'partnership' | 'other';
  source?: 'investors_page' | 'landing';
  message?: string;
  website?: string;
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
  /**
   * Pay this booking from the caller's in-app credit instead of the gateway. A BOOLEAN, not an amount: the server decides how much credit applies, because letting a client name the figure would put the money arithmetic on both sides of the wire.
   * 
   * Currently applies only when the balance covers the whole payable amount (deposit + guarantee fee); the booking is then confirmed immediately with no gateway hop. When the balance is short, the flag is ignored and the booking proceeds as a normal card payment — check `money.walletAppliedRial` in the response to see what actually happened rather than assuming.
   */
  useWalletCredit?: boolean;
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

export interface CreateReviewDto {
  /** Stars, 1–5. Also constrained by a CHECK in the database. */
  rating: number;
  /**
   * Optional free text. Capped at 500 characters — long enough for a real opinion, short enough that a profile page stays scannable.
   */
  comment?: string;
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

export interface CreateWalkInDto {
  /** Services performed; durations and prices are summed. */
  serviceIds: string[];
  /**
   * When the appointment starts, UTC. May be in the past — a provider recording this morning’s walk-in at lunchtime is the normal case.
   */
  startTime: string;
  /**
   * The client’s mobile. Required, because it is the only identity a client has on Vaghty — it is what links this visit to their history, their credibility, and any future booking they make themselves.
   */
  phone: string;
  /**
   * Only used when this phone is new to Vaghty. An existing client’s own name is never overwritten by a provider typing it differently.
   */
  clientName?: string;
}

export interface CredibilityResponse {
  /**
   * The tier this client is in platform-wide. `new` and `good` carry no penalty; `watch` is a warning with no financial effect; `restricted` means a 100% deposit floor everywhere; `suspended` means the account cannot book until a human reviews it.
   */
  tier: 'new' | 'good' | 'watch' | 'restricted' | 'suspended';
  /**
   * The personal deposit floor this tier earns, in basis points. Zero for most clients, and zero is the normal state — the service and platform floors still apply on top of it either way.
   */
  minDepositBp: number;
  /** No-shows inside the rolling window. */
  noShowCount: number;
  /**
   * Cancellations late enough to have cost the provider money. Tracked separately from no-shows because it is a weaker signal and does not by itself raise the floor.
   */
  lateCancelCount: number;
  /** Visits completed inside the window. */
  completedCount: number;
  /**
   * How long a strike counts against this client, in days. Returned rather than hard-coded in the app because it is an admin-editable platform setting, and a UI that states the wrong number is worse than one that states none.
   */
  windowDays: number;
  /**
   * How many no-shows inside the window it takes to reach the 100% floor. Also admin-editable, and what lets the app say "one more" precisely instead of vaguely.
   */
  strikesToMaxFloor: number;
  /**
   * When the OLDEST strike still counting leaves the window — the moment this record improves on its own, with no further action. Null when there is nothing to age out, which is the ordinary case.
   */
  restoresAt: string | null;
}

export interface CreditBalancesResponse {
  /** Remaining SMS credits. */
  sms: number;
  /** Remaining visibility credits. */
  visibility: number;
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

export interface EarningsResponse {
  /**
   * Held in escrow for appointments that have happened but whose dispute window has not closed. The client has paid; the money is not the provider's yet. Shown separately rather than folded into `available` because a provider who sees it as spendable and then cannot withdraw it concludes the platform is holding their money arbitrarily.
   */
  pendingRial: number;
  /**
   * Settled into the provider wallet and payable at the next payout run. Read from the ledger account balance, so it cannot drift from the entries that produced it. CAN BE NEGATIVE: a refund or a compensation charge may land after the provider was already paid out, and a negative balance blocks the next payout until it clears.
   */
  availableRial: number;
  /** Sum of every payout already marked paid. */
  paidOutRial: number;
  /**
   * Everything ever earned: paid out, plus what is in the wallet now, plus what is still in escrow. The answer to "has this been worth it".
   */
  lifetimeRial: number;
  /**
   * Vaghty's total take on this provider's bookings — commission plus guarantee fees. Disclosed rather than hidden: a provider who cannot see what the platform charged them will assume the worst, and the number is defensible.
   */
  platformFeeRial: number;
  /**
   * When the next payout run will sweep the wallet, ISO-8601. Null when there is nothing to pay out — no schedule is more honest than a date on which nothing will happen.
   */
  nextPayoutAt: string | null;
  /**
   * Whether a payout can actually run. False when no verified payout account is registered, or when the wallet is negative. The reason is in `payoutBlockedReason`.
   */
  payoutReady: boolean;
  /**
   * Why a payout cannot run, or null when it can. Each maps to a specific action the provider can take, which is the only reason to distinguish them — a single "payouts unavailable" tells them nothing to do.
   */
  payoutBlockedReason: 'no_account' | 'account_unverified' | 'negative_balance' | null | null;
}

export interface ExceptionResponse {
  id: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  type: 'day_off' | 'custom_block';
  note: string | null;
}

export interface FinancePositionResponse {
  /** What our ledger says sits in the Vandar pool. */
  cashVandarRial: number;
  /** Deposits held against appointments not yet settled. */
  escrowOutstandingRial: number;
  /** Client wallet credit — money we owe clients. */
  clientLiabilityRial: number;
  /** Positive provider wallets — money we owe providers. */
  providerLiabilityRial: number;
  /**
   * Negative provider wallets, reported positive: money owed *to* us. Split from `providerLiabilityRial` rather than netted, because a net figure understates what we owe everyone else.
   */
  providerDebitRial: number;
  /** escrow + client + provider liabilities. */
  totalLiabilityRial: number;
  /**
   * cash − liabilities. Should be >= 0 at all times; negative means the platform has spent custodial money.
   */
  platformSurplusRial: number;
}

export interface GmvReportResponse {
  from: string;
  to: string;
  rows: GmvRowResponse[];
}

export interface GmvRowResponse {
  /** Tehran month, YYYY-MM. */
  period: string;
  bookings: number;
  /**
   * Service value transacted, including remainders settled in cash — larger than what moved through the platform.
   */
  gmvRial: number;
  /** What actually moved through the gateway. */
  capturedRial: number;
  commissionRial: number;
  guaranteeFeeRial: number;
  /**
   * (commission + guarantee fee) ÷ GMV, in basis points. Computed here rather than in the client so every consumer reports the same take rate.
   */
  takeRateBp: number;
}

export interface HourBucketResponse {
  /** Tehran wall-clock hour. */
  hour: number;
  bookings: number;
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

export interface LeadAcceptedResponse {
  accepted: boolean;
}

export interface LedgerAccountResponse {
  id: string;
  kind: 'cash_vandar' | 'cash_in_transit' | 'client_wallet' | 'provider_wallet' | 'escrow' | 'revenue_guarantee_fee' | 'revenue_commission' | 'revenue_instant_settlement' | 'revenue_subscription' | 'revenue_visibility' | 'expense_gateway_wage' | 'expense_settlement_wage' | 'expense_compensation';
  /**
   * Decides the SIGN CONVENTION: assets and expenses increase with positive postings, liabilities and revenue with negative ones.
   */
  type: 'asset' | 'liability' | 'revenue' | 'expense';
  ownerType: 'client' | 'provider' | 'platform' | 'reservation';
  /** Null for the platform singletons (cash, revenue, expense lines). */
  ownerId: string | null;
  /** Accounting-signed, in Rial. Not flipped for readability. */
  balanceRial: number;
  /**
   * Whether this account may go below zero. True for provider wallets, which can carry a real debt; never for client wallets.
   */
  allowNegative: boolean;
}

export interface LedgerPostingResponse {
  id: string;
  accountId: string;
  /**
   * Which account this leg moved. Served alongside the id because a leg identified only by a UUID tells an auditor that money moved and not where — and the account list is paginated, so the app cannot reliably resolve the id itself.
   */
  accountKind: 'cash_vandar' | 'cash_in_transit' | 'client_wallet' | 'provider_wallet' | 'escrow' | 'revenue_guarantee_fee' | 'revenue_commission' | 'revenue_instant_settlement' | 'revenue_subscription' | 'revenue_visibility' | 'expense_gateway_wage' | 'expense_settlement_wage' | 'expense_compensation';
  accountOwnerType: 'client' | 'provider' | 'platform' | 'reservation';
  /** Null for the platform singletons. */
  accountOwnerId: string | null;
  /**
   * Accounting-signed, in Rial. The legs of one transaction sum to zero — a deferred constraint in the database enforces it, so a row here that does not balance cannot exist.
   */
  amountRial: number;
}

export interface LedgerTransactionResponse {
  id: string;
  /** What this entry represents, and the audit label to read it by. */
  kind: 'booking_capture' | 'remainder_capture' | 'escrow_release' | 'cancellation_settlement' | 'provider_fault_refund' | 'compensation' | 'wallet_applied_to_booking' | 'payout' | 'payout_reversal' | 'card_refund' | 'gateway_wage' | 'manual_adjustment' | 'subscription_charge' | 'visibility_charge';
  reservationId: string | null;
  paymentId: string | null;
  occurredAt: string;
  /** Free-text note written by whatever operation posted this. */
  description: string | null;
  /**
   * Every leg of the entry. Present because a transaction without its postings tells an operator that something happened and not what moved.
   */
  postings: LedgerPostingResponse[];
}

export interface MarkNotificationsReadDto {
  /**
   * Notifications to mark read. Omit the field entirely to mark all of them. Ids that are not yours simply match nothing — ownership is part of the WHERE clause, so this never errors and never leaks.
   */
  ids?: string[];
}

export interface MarkReadResponse {
  /**
   * How many notifications actually changed. Zero is a normal answer — it means they were already read, not that the request failed.
   */
  marked: number;
}

export interface NextAvailableResponse {
  startTime: string | null;
}

export interface NotificationResponse {
  id: string;
  /** What happened. The key the client renders copy from. */
  template: 'otp_code' | 'reservation_confirmed' | 'reservation_cancelled' | 'reminder_24h' | 'reminder_2h' | 'provider_reminder_24h' | 'provider_reminder_2h' | 'payout_sent' | 'provider_approved' | 'no_show_recorded' | 'payment_issue_apology' | 'settlement_requested';
  /**
   * Template variables — e.g. { reservationTime, clientName }. Shape varies by template and is documented with the copy, not here.
   */
  payload: Record<string, unknown>;
  channel: 'sms';
  /**
   * DELIVERY state — what the SMS gateway did. Unrelated to whether the recipient has read it; see `readAt`.
   */
  status: 'pending' | 'sent' | 'failed';
  sentAt: string | null;
  /** Null means unread. Set once and never moved by a re-read. */
  readAt: string | null;
  createdAt: string;
}

export interface OkResponse {
  ok: boolean;
}

export interface OtpRequestResponse {
  /** Seconds until the code expires. */
  expiresInSeconds: number;
}

export interface OverrideCredibilityDto {
  tier: 'new' | 'good' | 'watch' | 'restricted' | 'suspended';
  /**
   * Deposit floor in basis points. Omit to leave the current floor untouched and change only the tier.
   */
  effectiveMinDepositBp?: number;
  /** Why. Recorded in the application log with the operator’s id. */
  reason: string;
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
  /**
   * The lowest value this knob may take GIVEN what the others currently say — `min`, raised by any cross-key invariant that depends on it. Equal to `min` for the eight knobs that stand alone.
   */
  effectiveMin: number;
  /**
   * The highest value this knob may take given the others. Editing another knob can move this one, which is why both bounds travel with every read rather than being cached by the client.
   */
  effectiveMax: number;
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

export interface ProviderClientDetailResponse {
  clientId: string;
  /** Null is common and normal — a client identity is a phone. */
  name: string | null;
  phone: string;
  /** Bookings that were not abandoned holds. */
  visits: number;
  completed: number;
  /** Times this client did not turn up. */
  noShows: number;
  cancellations: number;
  firstVisitAt: string | null;
  lastVisitAt: string | null;
  /**
   * Gross price of this client’s completed bookings with THIS provider, in Rial. Not what the provider kept after commission, and not this client’s spend across the platform.
   */
  lifetimeValueRial: number;
  /**
   * The client’s PLATFORM-WIDE credibility tier — computed from their behaviour everywhere, not only with this provider. Shown because it explains why this client’s deposit floor may be higher than another’s, which providers otherwise read as a pricing bug.
   */
  credibilityTier: 'new' | 'good' | 'watch' | 'restricted' | 'suspended';
  /**
   * The personal deposit floor this client carries, in basis points. Zero means no personal minimum; the service and platform floors still apply.
   */
  credibilityMinDepositBp: number;
  /**
   * Whether this client’s phone is on the provider’s known-client roster — the roster that makes a booking commission-free because the provider brought them, not Vaghty.
   */
  onKnownClientRoster: boolean;
  /**
   * Recent bookings with this provider, newest first. Bounded, not paginated — the full record is the reservations list.
   */
  history: ProviderReservationResponse[];
}

export interface ProviderClientResponse {
  clientId: string;
  /** Null is common and normal — a client identity is a phone. */
  name: string | null;
  phone: string;
  /** Bookings that were not abandoned holds. */
  visits: number;
  completed: number;
  /** Times this client did not turn up. */
  noShows: number;
  cancellations: number;
  firstVisitAt: string | null;
  lastVisitAt: string | null;
  /**
   * Gross price of this client’s completed bookings with THIS provider, in Rial. Not what the provider kept after commission, and not this client’s spend across the platform.
   */
  lifetimeValueRial: number;
}

export interface ProviderPhotoResponse {
  id: string;
  /**
   * The original upload. Always present — the fallback when `variants` is null.
   */
  url: string;
  sortOrder: number;
  /**
   * WebP derivatives keyed by role (thumb 320w, card 800w, full 1600w), for `srcset`. Null for photos uploaded before derivatives existed; a narrow source may carry only `thumb`. Treat as an enhancement over `url`, never as a guaranteed set.
   */
  variants: Record<string, unknown> | null;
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
  /**
   * How much of payableNowRial was taken from the client's in-app credit rather than the gateway. Zero for an ordinary card booking.
   * 
   * When it equals payableNowRial the booking was confirmed on creation with no gateway hop at all — `POST /reservations` returns `status: 'confirmed'` and there is nothing to redirect to. A client asking to pay from credit with too small a balance gets zero here and the normal card flow, so read this rather than assuming the request was honoured.
   */
  walletAppliedRial: number;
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
  /**
   * Goodwill credit issued to the client on PROVIDER fault, in basis points of the service price, snapshotted at hold time. Charged to the provider — which is why provider wallets are allowed to go negative.
   * 
   * Exposed so the cancel confirmation can state what cancelling actually costs. A provider cancelling inside the window refunds the client in full INCLUDING the guarantee fee and is then debited this much on top; a dialog that says only "are you sure?" is asking them to agree to a charge nobody has named.
   */
  providerCompensationRateBp: number;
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
  /**
   * The provider-side money block — the client one plus commission and settlement. Present on the LIST because the provider-facing questions about a booking are money questions: how much is already escrowed, how much the client still owes at the chair, whether this one carries commission, and whether it has settled. `totalPriceRial` answers none of them, and it was the only figure the list carried. Adding it here costs no extra query — every column is already on the row the mapper was handed — and it is what lets the earnings and bookings screens render without an N+1 across a paginated list.
   */
  money: ProviderReservationMoneyResponse;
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
  /**
   * Mean rating over visible reviews, or NULL when there are none.
   * 
   * Null rather than 0, and the distinction is load-bearing: a new provider with no reviews must not render as a zero-star business. A UI should show nothing at all when this is null, never a default.
   */
  ratingAverage: number | null;
  /**
   * Number of visible reviews. Zero is the honest value here — unlike the average, a count of none means none.
   */
  ratingCount: number;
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
   * Which rule set the floor, so a UI can say "this salon asks for 50%" rather than only showing a number. `credibility` means the caller's own history raised it, and is returned only on an authenticated quote and only about the caller. Ties resolve downward — a credibility floor that merely matches what the salon already asked for is not reported as credibility, because it changed nothing.
   */
  floorReason: 'service' | 'platform' | 'credibility';
  /**
   * The caller's own credibility-derived deposit floor, in basis points. Zero for an anonymous quote and for any client with no strikes — which is nearly all of them. Present so a UI can name the amount rather than only the reason, and so it can tell "your floor is 100%" apart from "your floor is 0% and the salon asks 100%", which `floorReason` alone collapses.
   */
  credibilityFloorBp: number;
  /**
   * True when the basket totals zero. Free bookings take no deposit and no guarantee fee, and confirm without a gateway round-trip.
   */
  isFree: boolean;
}

export interface ReconcileResultResponse {
  runDate: string;
  status: 'pending' | 'matched' | 'mismatch' | 'unavailable';
  differenceRial: number | null;
  /**
   * True only when the two sides agree. False covers both a real mismatch and an unreachable gateway — read `status` to tell them apart.
   */
  matched: boolean;
}

export interface ReconciliationRunResponse {
  runDate: string;
  /**
   * `unavailable` means Vandar could not be reached — an operational problem. `mismatch` means the two sides disagree — a money incident. They are deliberately different statuses.
   */
  status: 'pending' | 'matched' | 'mismatch' | 'unavailable';
  ledgerCashRial: number | null;
  gatewayBalanceRial: number | null;
  /** gateway − ledger. Negative means the pool is short. */
  differenceRial: number | null;
  /** Ledger self-consistency, independent of anything Vandar says. */
  invariantsHealthy: boolean;
  completedAt: string | null;
}

export interface ReconciliationRunsResponse {
  runs: ReconciliationRunResponse[];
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

export interface RefundResponse {
  id: string;
  /**
   * Where the request got to. `succeeded` means the gateway accepted it; `pending` means it is committed to the ledger and in flight; `failed` means the ledger movement was reversed and nothing left the platform.
   */
  status: 'pending' | 'succeeded' | 'failed';
  /** What was sent back, in Rial. */
  amountRial: number;
}

export interface RegisterPayoutAccountDto {
  iban: string;
  /**
   * Checked against the account holder. Strongly recommended: without it only the IBAN’s existence is confirmed, not whose it is.
   */
  nationalCode?: string;
}

export interface ReorderPhotosDto {
  /**
   * Every one of the provider's photo ids, in the desired display order. Index 0 is the cover.
   */
  photoIds: string[];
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
  /**
   * How much of payableNowRial was taken from the client's in-app credit rather than the gateway. Zero for an ordinary card booking.
   * 
   * When it equals payableNowRial the booking was confirmed on creation with no gateway hop at all — `POST /reservations` returns `status: 'confirmed'` and there is nothing to redirect to. A client asking to pay from credit with too small a balance gets zero here and the normal card flow, so read this rather than assuming the request was honoured.
   */
  walletAppliedRial: number;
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

export interface RevenueLineResponse {
  /**
   * The ledger account kind the line came from — a revenue kind is income, an expense kind is cost. Enumerated so the admin app can key an exhaustive Persian label map off it.
   */
  kind: 'cash_vandar' | 'cash_in_transit' | 'client_wallet' | 'provider_wallet' | 'escrow' | 'revenue_guarantee_fee' | 'revenue_commission' | 'revenue_instant_settlement' | 'revenue_subscription' | 'revenue_visibility' | 'expense_gateway_wage' | 'expense_settlement_wage' | 'expense_compensation';
  amountRial: number;
}

export interface RevenueReportResponse {
  from: string;
  to: string;
  lines: RevenueLineResponse[];
  /** Sum of every line — revenue net of expense. */
  totalRial: number;
}

export interface ReviewResponse {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  clientName: string | null;
}

export interface ScheduleWarning {
  reservationId: string;
  startTime: string;
}

export interface SearchResultResponse {
  id: string;
  /** The public page: vaghty.com/:username. */
  username: string;
  displayName: string;
  /**
   * Vertical slug. A string, not a fixed enum — the taxonomy is data (GET /public/verticals), so a client may see a slug it has no icon for and must fall back rather than break.
   */
  category: string;
  city: string | null;
  bio: string | null;
  /**
   * Great-circle kilometres from the search origin. Null when no origin was given, or when this provider has no coordinates — the two are indistinguishable here on purpose, because neither is something the searcher can act on differently.
   */
  distanceKm: number | null;
  /** Mean rating over visible reviews. Null means unrated, not zero-rated. */
  ratingAverage: number | null;
  ratingCount: number;
  /**
   * True when this result occupies a PAID placement. Must be shown as such — see the class comment.
   */
  sponsored: boolean;
  /**
   * The provider's cover photo — portfolio index 0, the image they chose to represent themselves. Null when they have uploaded none, which a card must handle rather than assume away; a placeholder is correct and a broken image is not. Already public on the profile, so this discloses nothing new — it saves a request per card, not a permission.
   */
  coverPhotoUrl: string | null;
  /** How many bookable services this provider currently offers. */
  serviceCount: number;
  /**
   * The cheapest active service, in Rial — the "from X" on a card. Null when the provider has no active services, which is distinct from a price of zero and must not be rendered as «۰ تومان».
   */
  startingPriceRial: number | null;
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

export interface StatsBreakdownResponse {
  from: string;
  to: string;
  /** Highest-revenue services first, capped at 10. */
  topServices: TopServiceResponse[];
  /**
   * All 24 hours, densified — an hour with no bookings is a zero, so the histogram has a fixed width and the busiest hour is always comparable against the quietest.
   */
  hourHistogram: HourBucketResponse[];
  /** Client no-shows / decided bookings, in basis points. */
  noShowRateBp: number;
  /** Distinct clients with an appointment in the window. */
  distinctClients: number;
  /** Of those, how many booked more than once in the window. */
  repeatClients: number;
  /** repeatClients / distinctClients, in basis points. */
  repeatClientRateBp: number;
}

export interface StatsSummaryResponse {
  /** Echo of the resolved lower bound (Tehran date). */
  from: string;
  /** Echo of the resolved upper bound (Tehran date). */
  to: string;
  /**
   * Bookings whose appointment falls in the window, excluding holds. A hold is an un-checked-out cart, not a booking.
   */
  bookings: number;
  /**
   * Bookings that reached an outcome — completed, no-show or cancelled. The denominator of both rates below.
   */
  decidedBookings: number;
  completed: number;
  cancelled: number;
  noShow: number;
  /**
   * Gross service price of completed bookings, in Rial. What the client was charged — not what the provider keeps.
   */
  grossRevenueRial: number;
  /**
   * What the provider actually keeps, in Rial: the sum of the settlement decisions already recorded, after commission and cancellation splits. Lower than gross, and lags it — a booking settles after its dispute window closes.
   */
  netEarnedRial: number;
  /**
   * Mean gross price per completed booking, in Rial. Zero when nothing completed — never null, so a chart never has to branch.
   */
  averageTicketRial: number;
  /** completed / decidedBookings, in basis points. */
  completionRateBp: number;
  /** Client no-shows / decidedBookings, in basis points. */
  noShowRateBp: number;
  /**
   * Bookings from a client who had never booked with this provider before — ever, not merely within the window.
   */
  newClientBookings: number;
  returningClientBookings: number;
}

export interface StatsTimeseriesPointResponse {
  /**
   * Tehran calendar date at the start of the bucket, YYYY-MM-DD. For bucket=week this is the Monday.
   */
  bucket: string;
  bookings: number;
  completed: number;
  /** Gross revenue of completed bookings, in Rial. */
  revenueRial: number;
}

export interface StatsTimeseriesResponse {
  from: string;
  to: string;
  bucket: 'day' | 'week';
  /**
   * Every bucket in the range, zero-filled — a quiet Tuesday is a point at zero, not a missing point. Filling server-side means the chart never has to know the calendar, and two charts on two screens can never disagree about whether a gap is a zero or an absence.
   */
  points: StatsTimeseriesPointResponse[];
}

export interface SubscribeDto {
  planCode: 'free' | 'pro' | 'chain';
}

export interface SubscribeResponse {
  planCode: 'free' | 'pro' | 'chain';
  /** End of the period just paid for. */
  periodEnd: string;
}

export interface SubscriptionPlanResponse {
  code: 'free' | 'pro' | 'chain';
  nameEn: string;
  /** The name actually rendered in the panel. */
  nameFa: string;
  monthlyPriceRial: number;
  /** SMS credits granted at the start of each period. */
  smsCreditsPerPeriod: number;
  /** Visibility credits granted each period. */
  visibilityCreditsPerPeriod: number;
  /**
   * Per-plan feature switches and limits, as stored. Open-ended on purpose: a new entitlement is a row, not a migration.
   */
  entitlements: Record<string, unknown>;
}

export interface SubscriptionPlansResponse {
  plans: SubscriptionPlanResponse[];
}

export interface SubscriptionResponse {
  planCode: 'free' | 'pro' | 'chain';
  /** Null for a provider who has never subscribed to anything. */
  status: 'trialing' | 'active' | 'expired' | 'suspended' | null | null;
  /**
   * When the paid period ends. A cancelled subscription keeps this date — the period is honoured to its end, only auto-renewal stops.
   */
  periodEnd: string | null;
  autoRenew: boolean;
}

export interface TopServiceResponse {
  serviceId: string;
  /**
   * The name AS BOOKED, from the line-item snapshot — so a renamed service does not retroactively relabel last month.
   */
  serviceName: string;
  bookings: number;
  revenueRial: number;
}

export interface UnreadCountResponse {
  /** Unread notifications for the caller. */
  unread: number;
}

export interface UpdateClientDto {
  name?: string;
  preferredLang?: 'en' | 'fa';
}

export interface UpdateProviderDto {
  displayName?: string;
  category?: 'barber' | 'tattoo_artist' | 'makeup_artist' | 'other';
  bio?: string | null;
  address?: string | null;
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

export interface UsernameAvailabilityResponse {
  /** Echo of the queried username. */
  username: string;
  available: boolean;
  /** Null when available. */
  reason: 'format' | 'reserved' | 'taken' | null;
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

export interface VerifyPaymentDto {
  /**
   * The gateway's handle for the attempt. Vandar calls it `token` and returns it on the redirect; Zarinpal calls it `Authority`. Whatever it is called, it is only ever used to find our own payment row.
   */
  token: string;
  /**
   * The browser-supplied hint. `OK` means "the payer did not abandon checkout", nothing more — it can never cause a payment to succeed. Omitted, it is treated as OK and the gateway is asked directly, which is the safe default: verifying a payment that was never made returns a failure, whereas skipping verification on a payment that WAS made loses the money.
   */
  paymentStatus?: 'OK' | 'FAILED' | 'NOK';
}

export interface VerifyPaymentResponse {
  /**
   * succeeded: verified, the booking is confirmed. failed: the payer abandoned checkout or the gateway declined; nothing was charged. pending: the gateway could not be reached or answered ambiguously, a retry is queued, and THE MONEY MAY HAVE BEEN TAKEN — never render this as a failure, or the payer will pay twice. unknown: no payment matches the token.
   */
  state: 'succeeded' | 'failed' | 'pending' | 'unknown';
  /**
   * The booking this payment belongs to. Present for every state except `unknown`, so the page can show the booking itself rather than only a result.
   */
  reservationId?: string | null;
  /** What was charged, in Rial. Null when the token is unknown. */
  amountRial?: number | null;
}

export interface VerticalResponse {
  /** Stable identifier. This is what `?vertical=` takes. */
  slug: string;
  nameEn: string;
  nameFa: string;
  /**
   * Sensible starting duration for a new service in this vertical, in minutes. A tattoo session and a beard trim are not the same default, and that difference belongs in the row, not in a branch.
   */
  defaultDurationMin: number;
  /**
   * An icon NAME the client looks up in its own set — never a URL. Always render a fallback: a slug this client has never seen is the expected case, not an error.
   */
  iconName: string | null;
  sortOrder: number;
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
