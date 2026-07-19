import type { ReservationStatus } from '@/api/types';

/**
 * Which actions a provider may take on a reservation, and why not when not.
 *
 * Mirrors the backend's reservation state machine and its outcome window.
 * Duplicated deliberately rather than discovered by trial: letting the UI offer
 * a button that the API answers with `INVALID_STATE_TRANSITION` or
 * `OUTCOME_TOO_EARLY` teaches a provider that the app is unreliable. The
 * backend remains authoritative — this only decides what to *show*.
 *
 * Pure and React-free so every status/timing combination is unit-testable
 * without rendering.
 */

/** Backend `outcome.windowHours`. After this, the outcome-default job has
 *  already resolved the booking and manual entry is refused. */
export const OUTCOME_WINDOW_HOURS = 48;

export type ActionReason =
  | 'ok'
  | 'not_confirmed'
  | 'too_early'
  | 'window_closed'
  | 'already_resolved';

export interface ActionAvailability {
  allowed: boolean;
  reason: ActionReason;
}

const RESOLVED: ReservationStatus[] = [
  'completed',
  'no_show_client',
  'no_show_provider',
  'cancelled_client',
  'cancelled_provider',
];

export function isResolved(status: ReservationStatus): boolean {
  return RESOLVED.includes(status);
}

/** Statuses at or past `confirmed`, which is when the backend exposes the
 *  counterparty's phone number. */
export function canSeeClientPhone(status: ReservationStatus): boolean {
  switch (status) {
    case 'held':
      return false;
    case 'confirmed':
    case 'completed':
    case 'no_show_client':
    case 'no_show_provider':
    case 'cancelled_client':
    case 'cancelled_provider':
      return true;
  }
}

/**
 * Recording an outcome is only possible on a confirmed booking whose
 * appointment has already ended, and only within the outcome window.
 */
export function canRecordOutcome(
  status: ReservationStatus,
  endTime: Date,
  now: Date,
): ActionAvailability {
  if (isResolved(status)) {
    return { allowed: false, reason: 'already_resolved' };
  }
  if (status !== 'confirmed') {
    return { allowed: false, reason: 'not_confirmed' };
  }
  if (now.getTime() < endTime.getTime()) {
    return { allowed: false, reason: 'too_early' };
  }
  const deadline = endTime.getTime() + OUTCOME_WINDOW_HOURS * 3_600_000;
  if (now.getTime() > deadline) {
    return { allowed: false, reason: 'window_closed' };
  }
  return { allowed: true, reason: 'ok' };
}

/**
 * A provider may cancel a confirmed booking at any time — there is no
 * provider-side cancellation window. The money consequence is severe (full
 * refund to the client, nothing to the provider), which is a matter for the
 * confirmation copy, not for blocking the action.
 */
export function canCancel(status: ReservationStatus): ActionAvailability {
  if (isResolved(status)) {
    return { allowed: false, reason: 'already_resolved' };
  }
  if (status !== 'confirmed') {
    return { allowed: false, reason: 'not_confirmed' };
  }
  return { allowed: true, reason: 'ok' };
}

/** Milliseconds left to record an outcome, or null when not applicable. */
export function outcomeWindowRemainingMs(
  status: ReservationStatus,
  endTime: Date,
  now: Date,
): number | null {
  if (status !== 'confirmed' || now.getTime() < endTime.getTime()) return null;
  const remaining =
    endTime.getTime() + OUTCOME_WINDOW_HOURS * 3_600_000 - now.getTime();
  return remaining > 0 ? remaining : 0;
}

export interface MoneyBreakdown {
  servicePriceRial: number;
  bookingFeeRial: number;
  /** What the client paid in total: service + platform fee. */
  clientTotalRial: number;
  /** What the provider receives — the full service price. The fee is charged
   *  on top, to the client, never deducted from the provider's share. */
  providerReceivesRial: number;
  isFree: boolean;
}

/**
 * Splits a reservation into the lines the detail screen must show separately.
 *
 * The 50,000 fee is never folded into the service price — that rule is what
 * makes the "you keep the full service price" proposition verifiable rather
 * than merely asserted (docs/design-system.md, grep-enforced).
 */
export function moneyBreakdown(
  totalPriceRial: number,
  bookingFeeRial: number | undefined,
): MoneyBreakdown {
  const fee = bookingFeeRial ?? 0;
  return {
    servicePriceRial: totalPriceRial,
    bookingFeeRial: fee,
    clientTotalRial: totalPriceRial + fee,
    providerReceivesRial: totalPriceRial,
    isFree: totalPriceRial === 0,
  };
}
