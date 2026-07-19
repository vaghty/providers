/**
 * Mirrors the backend DTOs. Money is always Rial (`*Rial`), instants are
 * always ISO-8601 UTC, and `date` strings are always Gregorian YYYY-MM-DD in
 * Tehran — the UI renders Jalali but never sends it.
 *
 * Endpoints marked (B#) are the backend extensions specified in
 * providers/docs/roadmap.md §4 and do not exist on the current backend yet.
 */

/**
 * Platform capabilities, from GET /public/config. Read at runtime rather than
 * hardcoded: "payments are off" is temporary, and a cached build that assumed
 * it would keep telling providers their paid services are unbookable long
 * after the gateway went live.
 */
export interface PlatformConfig {
  paymentsEnabled: boolean;
  bookingFeeRial: number;
}

/** Read-only iCalendar subscription feed for the provider's own bookings. */
export interface CalendarFeed {
  enabled: boolean;
  url: string | null;
  /** Tapping this on a phone opens the calendar app with a subscribe prompt,
   *  rather than downloading a file the provider then has to find. */
  webcalUrl: string | null;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export type ProviderStatus = 'pending' | 'approved' | 'suspended';
export type ProviderCategory =
  | 'barber'
  | 'tattoo_artist'
  | 'makeup_artist'
  | 'other';
export type Language = 'fa' | 'en';

export type ReservationStatus =
  | 'held'
  | 'confirmed'
  | 'completed'
  | 'no_show_client'
  | 'no_show_provider'
  | 'cancelled_client'
  | 'cancelled_provider';

export type ExceptionType = 'day_off' | 'custom_block';
export type ReservationOutcome = 'completed' | 'no_show_client';

/* ------------------------------- auth -------------------------------- */

export interface OtpRequestResponse {
  expiresInSeconds: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  profileComplete: boolean;
  role: 'client' | 'provider' | 'admin';
}

/* ----------------------------- provider ------------------------------ */

export interface ProviderPhoto {
  id: string;
  url: string;
  sortOrder: number;
}

export interface Provider {
  id: string;
  username: string;
  phone: string;
  phoneVerifiedAt: string | null;
  displayName: string | null;
  category: ProviderCategory | null;
  bio: string | null;
  address: string | null;
  status: ProviderStatus;
  preferredLang: Language;
  profileComplete: boolean;
  photos: ProviderPhoto[];
  createdAt: string;
}

export interface UpdateProviderPayload {
  displayName?: string;
  category?: ProviderCategory;
  bio?: string;
  address?: string;
  preferredLang?: Language;
}

/* ----------------------------- services ------------------------------ */

export interface Service {
  id: string;
  name: string;
  durationMin: number;
  priceRial: number;
  active: boolean;
  isFullPrice: boolean;
}

export interface CreateServicePayload {
  name: string;
  durationMin: number;
  priceRial: number;
  isFullPrice?: boolean;
}

export type UpdateServicePayload = Partial<CreateServicePayload>;

/* ---------------------------- schedule ------------------------------- */

export interface WorkingHoursRange {
  id: string;
  /** "HH:mm", Tehran local. */
  startTime: string;
  endTime: string;
}

export interface WorkingHoursDay {
  /** 0 = Sunday … 6 = Saturday, matching `tehranWeekday` in lib/time.ts. */
  dayOfWeek: number;
  ranges: WorkingHoursRange[];
}

export interface PutWorkingHoursPayload {
  ranges: { dayOfWeek: number; startTime: string; endTime: string }[];
}

/** Advisory, never blocking: a confirmed booking no longer fits the schedule
 *  that was just saved. The save succeeded; the UI must surface these. */
export interface ScheduleWarning {
  reservationId: string;
  startTime: string;
}

export interface PutWorkingHoursResponse {
  workingHours: WorkingHoursDay[];
  warnings: ScheduleWarning[];
}

export interface ScheduleException {
  id: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  type: ExceptionType;
  note: string | null;
}

export interface CreateExceptionPayload {
  date: string;
  type: ExceptionType;
  startTime?: string;
  endTime?: string;
  note?: string;
}

export interface CreateExceptionResponse {
  exception: ScheduleException;
  warnings: ScheduleWarning[];
}

/* --------------------------- reservations ---------------------------- */

export interface ProviderReservation {
  id: string;
  status: ReservationStatus;
  startTime: string;
  endTime: string;
  totalPriceRial: number;
  totalDurationMin: number;
  clientName: string | null;
  /** Present only for confirmed-and-later statuses — the phone-exposure rule
   *  is enforced by the backend DTO and mirrored in the UI. */
  clientPhone?: string;
}

export interface ReservationLineItem {
  serviceId: string;
  name: string;
  durationMin: number;
  priceRial: number;
}

export interface ReservationDetail extends ProviderReservation {
  providerId: string;
  clientId: string;
  lineItems: ReservationLineItem[];
  /** The 50,000 Toman platform fee, snapshotted at booking time. Rendered as
   *  its own labeled line — never folded into the service price. */
  bookingFeeRial?: number;
  settlementProviderPayableRial?: number;
  cancellationReason?: string | null;
}

export interface ListReservationsQuery {
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
  status?: ReservationStatus;
}

/* ------------------------- agenda (B6) ------------------------------- */

export interface AgendaResponse {
  from: string;
  to: string;
  reservations: ProviderReservation[];
  workingHours: WorkingHoursDay[];
  exceptions: ScheduleException[];
}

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

/* --------------------------- earnings (B7) ---------------------------- */

export interface EarningsSummary {
  /** In escrow — outcome not yet recorded, money not yet releasable. */
  pendingRial: number;
  /** Outcome recorded, awaiting settlement. */
  availableRial: number;
  paidOutRial: number;
  lifetimeRial: number;
  platformFeeRial: number;
}

export interface PayoutLineItem {
  reservationId: string;
  amountRial: number;
}

export interface Payout {
  id: string;
  periodStart: string;
  periodEnd: string;
  totalAmountRial: number;
  status: 'pending' | 'paid';
  paidAt: string | null;
  lineItems: PayoutLineItem[];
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
