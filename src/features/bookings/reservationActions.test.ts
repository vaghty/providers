import { describe, expect, it } from 'vitest';
import type { ProviderReservationMoneyResponse } from '@/api/types';
import {
  OUTCOME_WINDOW_HOURS,
  canCancel,
  canRecordOutcome,
  canSeeClientPhone,
  isResolved,
  providerMoneyView,
  outcomeWindowRemainingMs,
} from '@/features/bookings/reservationActions';
import type { ReservationStatus } from '@/api/types';

const END = new Date('2026-07-20T10:00:00Z');
const hoursAfterEnd = (h: number) => new Date(END.getTime() + h * 3_600_000);

const ALL_STATUSES: ReservationStatus[] = [
  'held',
  'confirmed',
  'completed',
  'no_show_client',
  'no_show_provider',
  'cancelled_client',
  'cancelled_provider',
];

describe('isResolved', () => {
  it('treats held and confirmed as open', () => {
    expect(isResolved('held')).toBe(false);
    expect(isResolved('confirmed')).toBe(false);
  });

  it('treats every terminal status as resolved', () => {
    for (const status of ALL_STATUSES.filter(
      (s) => s !== 'held' && s !== 'confirmed',
    )) {
      expect(isResolved(status)).toBe(true);
    }
  });
});

describe('canSeeClientPhone', () => {
  it('hides the phone on an unpaid hold', () => {
    // The backend omits it from the DTO too; this keeps the UI honest rather
    // than rendering an empty field.
    expect(canSeeClientPhone('held')).toBe(false);
  });

  it('exposes it from confirmed onward', () => {
    expect(canSeeClientPhone('confirmed')).toBe(true);
    expect(canSeeClientPhone('completed')).toBe(true);
    expect(canSeeClientPhone('cancelled_client')).toBe(true);
  });

  it('has an answer for every status', () => {
    for (const status of ALL_STATUSES) {
      expect(typeof canSeeClientPhone(status)).toBe('boolean');
    }
  });
});

describe('canRecordOutcome', () => {
  it('refuses before the appointment has ended', () => {
    expect(canRecordOutcome('confirmed', END, hoursAfterEnd(-1))).toEqual({
      allowed: false,
      reason: 'too_early',
    });
  });

  it('allows immediately after it ends', () => {
    expect(canRecordOutcome('confirmed', END, hoursAfterEnd(0.1))).toEqual({
      allowed: true,
      reason: 'ok',
    });
  });

  it('allows right up to the window edge', () => {
    expect(
      canRecordOutcome('confirmed', END, hoursAfterEnd(OUTCOME_WINDOW_HOURS)),
    ).toEqual({ allowed: true, reason: 'ok' });
  });

  it('refuses past the window, where the default job has already resolved it', () => {
    expect(
      canRecordOutcome(
        'confirmed',
        END,
        hoursAfterEnd(OUTCOME_WINDOW_HOURS + 0.1),
      ),
    ).toEqual({ allowed: false, reason: 'window_closed' });
  });

  it('refuses on an unpaid hold', () => {
    expect(canRecordOutcome('held', END, hoursAfterEnd(1))).toEqual({
      allowed: false,
      reason: 'not_confirmed',
    });
  });

  it('refuses on an already-resolved booking, and says which', () => {
    expect(canRecordOutcome('completed', END, hoursAfterEnd(1)).reason).toBe(
      'already_resolved',
    );
    expect(
      canRecordOutcome('cancelled_provider', END, hoursAfterEnd(1)).reason,
    ).toBe('already_resolved');
  });

  it('reports resolved before timing — a cancelled booking is not "too early"', () => {
    expect(canRecordOutcome('cancelled_client', END, hoursAfterEnd(-5)).reason)
      .toBe('already_resolved');
  });
});

describe('canCancel', () => {
  it('allows a provider to cancel a confirmed booking at any time', () => {
    // There is no provider-side cancellation window; the money consequence is
    // handled by the confirmation copy, not by blocking.
    expect(canCancel('confirmed')).toEqual({ allowed: true, reason: 'ok' });
  });

  it('refuses on an unpaid hold', () => {
    expect(canCancel('held').reason).toBe('not_confirmed');
  });

  it('refuses on anything already resolved', () => {
    expect(canCancel('completed').reason).toBe('already_resolved');
    expect(canCancel('cancelled_client').reason).toBe('already_resolved');
  });
});

describe('outcomeWindowRemainingMs', () => {
  it('is null before the appointment ends', () => {
    expect(outcomeWindowRemainingMs('confirmed', END, hoursAfterEnd(-1))).toBeNull();
  });

  it('is null for a status that cannot take an outcome', () => {
    expect(outcomeWindowRemainingMs('completed', END, hoursAfterEnd(1))).toBeNull();
  });

  it('counts down from the full window', () => {
    expect(outcomeWindowRemainingMs('confirmed', END, hoursAfterEnd(0))).toBe(
      OUTCOME_WINDOW_HOURS * 3_600_000,
    );
  });

  it('clamps at zero rather than going negative', () => {
    expect(
      outcomeWindowRemainingMs(
        'confirmed',
        END,
        hoursAfterEnd(OUTCOME_WINDOW_HOURS + 10),
      ),
    ).toBe(0);
  });
});

/**
 * The provider's view of a booking's money.
 *
 * These replace the `moneyBreakdown` tests wholesale. Those asserted the
 * Generation-2 proposition — a flat 50,000 Toman fee charged to the client on
 * top, with the provider keeping 100% of the service price — which is no
 * longer the product. Adapting them would have preserved assertions about
 * money movements that do not happen.
 */
describe('providerMoneyView', () => {
  const POLICY = {
    farHours: 48,
    nearHours: 24,
    midPenaltyBp: 5000,
    disputeWindowHours: 24,
  };

  function money(
    over: Partial<ProviderReservationMoneyResponse> = {},
  ): ProviderReservationMoneyResponse {
    return {
      totalPriceRial: 5_000_000,
      depositFloorBp: 3000,
      depositRial: 1_500_000,
      guaranteeFeeRial: 175_000,
      walletAppliedRial: 0,
      payableNowRial: 1_675_000,
      remainderRial: 3_500_000,
      remainderStatus: 'not_due',
      cancellationPolicy: POLICY,
      commissionApplies: false,
      commissionRateBp: 0,
      settlementProviderPayableRial: null,
      settlementPlatformFeeRial: null,
      settlementSettledAt: null,
      providerCompensationRateBp: 1000,
      ...over,
    };
  }

  it('splits escrow from what is owed at the chair', () => {
    // The two are never summed into one "you are owed" figure: escrow is
    // collected, the remainder depends on the client turning up.
    const view = providerMoneyView(money());
    expect(view.fromEscrowRial).toBe(1_500_000);
    expect(view.atChairRial).toBe(3_500_000);
    expect(view.providerTotalRial).toBe(5_000_000);
  });

  it('takes no commission on a repeat or provider-sourced booking', () => {
    const view = providerMoneyView(money());
    expect(view.commissionRial).toBe(0);
    expect(view.fromEscrowRial).toBe(view.depositRial);
  });

  it('deducts commission from escrow on a first Vaghty-sourced booking', () => {
    // 10% of the SERVICE price, not of the deposit — the commission is a
    // share of the booking's value, and computing it off the deposit would
    // make it vary with how much the client chose to prepay.
    const view = providerMoneyView(
      money({ commissionApplies: true, commissionRateBp: 1000 }),
    );
    expect(view.commissionRial).toBe(500_000);
    expect(view.fromEscrowRial).toBe(1_000_000);
  });

  it('never lets commission push the escrow share below zero', () => {
    // The platform enforces that the deposit floor is never below the
    // commission rate, so this should be unreachable — clamped anyway,
    // because a negative "your share" on screen is worse than a wrong zero.
    const view = providerMoneyView(
      money({
        depositRial: 100_000,
        commissionApplies: true,
        commissionRateBp: 1000,
      }),
    );
    expect(view.fromEscrowRial).toBe(0);
  });

  it('uses the settled figures verbatim once settlement has run', () => {
    // The ledger is the authority on what actually moved. Recomputing after
    // settlement could disagree with it by rounding, and a provider whose
    // screen and payout differ by one Rial opens a support ticket.
    const view = providerMoneyView(
      money({
        commissionApplies: true,
        commissionRateBp: 1000,
        settlementProviderPayableRial: 987_654,
        settlementPlatformFeeRial: 512_346,
        settlementSettledAt: '2026-08-20T00:00:00Z',
      }),
    );
    expect(view.settled).toBe(true);
    expect(view.fromEscrowRial).toBe(987_654);
    expect(view.commissionRial).toBe(512_346);
  });

  it('prices a provider-fault cancellation including the goodwill charge', () => {
    // Refund the deposit AND the guarantee fee, then debit 10% of the service
    // price as compensation. The old copy mentioned only the refund, which
    // understated what cancelling costs the provider.
    const view = providerMoneyView(money());
    expect(view.cancellationCostRial).toBe(1_500_000 + 175_000 + 500_000);
  });

  it('marks a free booking', () => {
    const view = providerMoneyView(
      money({
        totalPriceRial: 0,
        depositRial: 0,
        guaranteeFeeRial: 0,
        payableNowRial: 0,
        remainderRial: 0,
      }),
    );
    expect(view.isFree).toBe(true);
    expect(view.providerTotalRial).toBe(0);
  });
});
