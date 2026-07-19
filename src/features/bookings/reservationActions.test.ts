import { describe, expect, it } from 'vitest';
import {
  OUTCOME_WINDOW_HOURS,
  canCancel,
  canRecordOutcome,
  canSeeClientPhone,
  isResolved,
  moneyBreakdown,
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

describe('moneyBreakdown', () => {
  it('keeps the fee as its own line, never folded into the price', () => {
    const money = moneyBreakdown(2_500_000, 500_000);
    expect(money.servicePriceRial).toBe(2_500_000);
    expect(money.bookingFeeRial).toBe(500_000);
  });

  it('charges the fee on top, to the client', () => {
    const money = moneyBreakdown(2_500_000, 500_000);
    expect(money.clientTotalRial).toBe(3_000_000);
  });

  it('leaves the provider the full service price — the fee is never deducted', () => {
    // This is the entire product proposition; if it ever fails, the pitch is
    // a lie.
    const money = moneyBreakdown(2_500_000, 500_000);
    expect(money.providerReceivesRial).toBe(2_500_000);
  });

  it('treats a missing fee as zero rather than NaN', () => {
    const money = moneyBreakdown(2_500_000, undefined);
    expect(money.bookingFeeRial).toBe(0);
    expect(money.clientTotalRial).toBe(2_500_000);
  });

  it('marks a free booking, which carries no fee while payments are off', () => {
    const money = moneyBreakdown(0, 0);
    expect(money.isFree).toBe(true);
    expect(money.clientTotalRial).toBe(0);
    expect(money.providerReceivesRial).toBe(0);
  });
});
