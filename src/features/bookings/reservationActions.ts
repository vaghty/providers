import type {
  ProviderReservationMoneyResponse,
  ReservationStatus,
} from '@/api/types';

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

/**
 * A booking's money, from the provider's side.
 *
 * ── WHAT THIS REPLACES ────────────────────────────────────────────────────
 *
 * The previous version modelled a flat 50,000 Toman platform fee charged to
 * the client on top of the service price, with the provider keeping 100% of
 * the price. That product no longer exists. Under the deposit model the
 * client pays a deposit plus «ضمانت نوبت» up front into escrow, owes the
 * remainder at the chair, and Vaghty takes a percentage commission out of
 * escrow — but only on a client's first Vaghty-sourced booking.
 *
 * The old helper is not adapted, it is replaced: every field it had described
 * a movement of money that does not happen.
 *
 * ── THE ONE THING A PROVIDER ACTUALLY WANTS TO KNOW ───────────────────────
 *
 * "How much of this is mine, and when?" That splits in two, and both halves
 * have to be on screen:
 *
 *   fromEscrowRial   what the platform will pay out — the deposit less
 *                    commission. Real money, already collected, arriving at
 *                    the next payout run.
 *   atChairRial      what the client still owes in person. Real money, but
 *                    the platform never touches it and never guarantees it.
 *
 * Showing only their sum would tell a provider they are owed a figure that
 * partly depends on the client turning up.
 */
export interface ProviderMoneyView {
  servicePriceRial: number;
  /** In escrow now: what the client deposited. */
  depositRial: number;
  /**
   * «ضمانت نوبت» — the client's guarantee fee. Shown because it is on the
   * client's receipt and providers get asked about it, and labelled as going
   * to Vaghty because it is not, and never was, provider revenue.
   */
  guaranteeFeeRial: number;
  /** Still owed in person. */
  atChairRial: number;
  /** Commission Vaghty takes from escrow. Zero on most bookings. */
  commissionRial: number;
  commissionApplies: boolean;
  /** The provider's share of escrow: deposit less commission. */
  fromEscrowRial: number;
  /** fromEscrow + atChair — the provider's total, if the client attends. */
  providerTotalRial: number;
  /** True once escrow has been released and the books closed. */
  settled: boolean;
  /**
   * What a PROVIDER-fault cancellation costs, on top of refunding the client
   * in full including the guarantee fee. Charged to the provider's wallet,
   * which is why that wallet may go negative.
   */
  cancellationCostRial: number;
  isFree: boolean;
}

/**
 * Derives the provider's view from the server's money block.
 *
 * Every input is a snapshot taken at hold time, so this stays correct for an
 * old booking after an admin changes the platform's rates — which is the
 * whole reason those values are columns on the reservation rather than a
 * second settings lookup.
 *
 * Once settlement has run, the settled figures are used verbatim instead of
 * being recomputed: the ledger is the authority on what actually moved, and a
 * recomputation that disagreed with it by one Rial would be a support ticket.
 */
export function providerMoneyView(
  money: ProviderReservationMoneyResponse,
): ProviderMoneyView {
  const settled = money.settlementSettledAt != null;

  const commissionRial = settled
    ? (money.settlementPlatformFeeRial ?? 0)
    : money.commissionApplies
      ? Math.round((money.totalPriceRial * money.commissionRateBp) / 10_000)
      : 0;

  const fromEscrowRial = settled
    ? (money.settlementProviderPayableRial ?? 0)
    : Math.max(0, money.depositRial - commissionRial);

  return {
    servicePriceRial: money.totalPriceRial,
    depositRial: money.depositRial,
    guaranteeFeeRial: money.guaranteeFeeRial,
    atChairRial: money.remainderRial,
    commissionRial,
    commissionApplies: money.commissionApplies,
    fromEscrowRial,
    providerTotalRial: fromEscrowRial + money.remainderRial,
    settled,
    cancellationCostRial:
      money.depositRial +
      money.guaranteeFeeRial +
      Math.round(
        (money.totalPriceRial * money.providerCompensationRateBp) / 10_000,
      ),
    isFree: money.totalPriceRial === 0,
  };
}
