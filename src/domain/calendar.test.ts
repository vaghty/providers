import { describe, expect, it } from 'vitest';
import {
  bucketByTehranDay,
  hourMarks,
  layoutEvents,
  monthGridDays,
  occupiesSlot,
  offsetRatio,
  rangesForDay,
  reservationTone,
  rulerBounds,
} from '@/domain/calendar';
import { endOfJalaliMonth, tehranWeekday } from '@/domain/time';

const range = (startMin: number, endMin: number) => ({ startMin, endMin });
const id = (e: { startMin: number; endMin: number }) => e;

describe('rulerBounds', () => {
  it('falls back to a sane default day when there is nothing to show', () => {
    expect(rulerBounds([], [])).toEqual({ startMin: 480, endMin: 1200 });
  });

  it('pads working hours out to whole hours with an hour of breathing room', () => {
    expect(rulerBounds([{ start: 540, end: 1080 }], [])).toEqual({
      startMin: 480,
      endMin: 1140,
    });
  });

  it('widens to cover a booking that falls outside working hours', () => {
    // A 07:00 booking on a 09:00–18:00 day must still be visible.
    const bounds = rulerBounds([{ start: 540, end: 1080 }], [range(420, 480)]);
    expect(bounds.startMin).toBeLessThanOrEqual(420);
  });

  it('never runs past midnight', () => {
    const bounds = rulerBounds([{ start: 1380, end: 1440 }], []);
    expect(bounds.endMin).toBe(1440);
  });

  it('never starts before midnight', () => {
    expect(rulerBounds([{ start: 0, end: 120 }], []).startMin).toBe(0);
  });
});

describe('hourMarks', () => {
  it('lists each whole hour in range', () => {
    expect(hourMarks({ startMin: 480, endMin: 720 })).toEqual([480, 540, 600, 660, 720]);
  });

  it('starts at the first whole hour when bounds are mid-hour', () => {
    expect(hourMarks({ startMin: 510, endMin: 630 })[0]).toBe(540);
  });
});

describe('offsetRatio', () => {
  it('places the start of the ruler at 0', () => {
    expect(offsetRatio(480, { startMin: 480, endMin: 1200 })).toBe(0);
  });

  it('places the end of the ruler at 1', () => {
    expect(offsetRatio(1200, { startMin: 480, endMin: 1200 })).toBe(1);
  });

  it('places the midpoint at 0.5', () => {
    expect(offsetRatio(840, { startMin: 480, endMin: 1200 })).toBe(0.5);
  });

  it('does not divide by zero on a degenerate ruler', () => {
    expect(offsetRatio(600, { startMin: 600, endMin: 600 })).toBe(0);
  });
});

describe('layoutEvents', () => {
  it('gives a lone event the full width', () => {
    const [only] = layoutEvents([range(540, 600)], id);
    expect(only).toMatchObject({ column: 0, columns: 1 });
  });

  it('keeps sequential events in a single column', () => {
    const laid = layoutEvents([range(540, 600), range(600, 660)], id);
    expect(laid.every((e) => e.columns === 1 && e.column === 0)).toBe(true);
  });

  it('treats a touching boundary as non-overlapping', () => {
    // 09:00–10:00 and 10:00–11:00 share an endpoint but do not overlap.
    const laid = layoutEvents([range(540, 600), range(600, 660)], id);
    expect(laid[1]?.column).toBe(0);
  });

  it('splits two genuinely overlapping events into two columns', () => {
    const laid = layoutEvents([range(540, 660), range(600, 720)], id);
    expect(laid.map((e) => e.column)).toEqual([0, 1]);
    expect(laid.every((e) => e.columns === 2)).toBe(true);
  });

  it('gives every event in a cluster the same column count so widths line up', () => {
    const laid = layoutEvents(
      [range(540, 720), range(560, 700), range(580, 690)],
      id,
    );
    expect(new Set(laid.map((e) => e.columns))).toEqual(new Set([3]));
  });

  it('reuses a freed column after an event ends', () => {
    const laid = layoutEvents(
      [range(540, 600), range(550, 700), range(610, 660)],
      id,
    );
    // The third starts after the first ended, so it reclaims column 0.
    const third = laid.find((e) => e.startMin === 610);
    expect(third?.column).toBe(0);
  });

  it('starts a fresh cluster once everything has ended', () => {
    const laid = layoutEvents(
      [range(540, 660), range(600, 720), range(800, 860)],
      id,
    );
    const isolated = laid.find((e) => e.startMin === 800);
    expect(isolated?.columns).toBe(1);
  });

  it('handles an empty list', () => {
    expect(layoutEvents([], id)).toEqual([]);
  });

  it('sorts unordered input before laying out', () => {
    const laid = layoutEvents([range(800, 860), range(540, 600)], id);
    expect(laid[0]?.startMin).toBe(540);
  });
});

describe('rangesForDay', () => {
  const week = [
    {
      dayOfWeek: 6,
      ranges: [
        { id: 'b', startTime: '14:00', endTime: '18:00' },
        { id: 'a', startTime: '09:00', endTime: '12:00' },
      ],
    },
  ];

  it('returns sorted minute ranges for the requested day', () => {
    expect(rangesForDay(week, 6)).toEqual([
      { start: 540, end: 720 },
      { start: 840, end: 1080 },
    ]);
  });

  it('returns nothing for a closed day', () => {
    expect(rangesForDay(week, 5)).toEqual([]);
  });
});

describe('occupiesSlot', () => {
  it('counts held and confirmed as occupying', () => {
    expect(occupiesSlot('held')).toBe(true);
    expect(occupiesSlot('confirmed')).toBe(true);
  });

  it('counts a completed or no-show appointment as occupying — the time was used', () => {
    expect(occupiesSlot('completed')).toBe(true);
    expect(occupiesSlot('no_show_client')).toBe(true);
  });

  it('frees the slot on cancellation, or the day would look full when it is not', () => {
    expect(occupiesSlot('cancelled_client')).toBe(false);
    expect(occupiesSlot('cancelled_provider')).toBe(false);
  });
});

describe('reservationTone', () => {
  it('maps every status to a tone', () => {
    const statuses = [
      'held',
      'confirmed',
      'completed',
      'no_show_client',
      'no_show_provider',
      'cancelled_client',
      'cancelled_provider',
    ] as const;
    for (const status of statuses) {
      expect(reservationTone(status)).toBeTruthy();
    }
  });

  it('distinguishes a missed appointment from a cancelled one', () => {
    expect(reservationTone('no_show_client')).toBe('missed');
    expect(reservationTone('cancelled_client')).toBe('cancelled');
  });
});

describe('bucketByTehranDay', () => {
  /**
   * The bug this function exists to prevent. 21:00 UTC on the 24th is already
   * 00:30 on the 25th in Tehran (+03:30), so a UTC-based bucketing files this
   * appointment under the wrong day — and every appointment before 03:30
   * local, which is all of them for a salon.
   */
  it('files an appointment under its TEHRAN day, not its UTC day', () => {
    const buckets = bucketByTehranDay([
      { startTime: '2026-08-24T21:00:00.000Z' },
    ]);
    expect([...buckets.keys()]).toEqual(['2026-08-25']);
  });

  it('groups several appointments on one day into one bucket', () => {
    const buckets = bucketByTehranDay([
      { startTime: '2026-08-25T06:00:00.000Z' },
      { startTime: '2026-08-25T08:00:00.000Z' },
      { startTime: '2026-08-26T06:00:00.000Z' },
    ]);
    expect(buckets.get('2026-08-25')).toHaveLength(2);
    expect(buckets.get('2026-08-26')).toHaveLength(1);
  });

  it('returns an empty map rather than null for no appointments', () => {
    expect(bucketByTehranDay([]).size).toBe(0);
  });

  it('preserves input order inside a bucket', () => {
    const buckets = bucketByTehranDay([
      { startTime: '2026-08-25T06:00:00.000Z', id: 'a' },
      { startTime: '2026-08-25T08:00:00.000Z', id: 'b' },
    ]);
    expect(buckets.get('2026-08-25')?.map((r) => r.id)).toEqual(['a', 'b']);
  });
});

describe('monthGridDays', () => {
  it('always renders six whole weeks, so the grid never changes height', () => {
    const cells = monthGridDays('2026-08-23', '2026-09-21');
    expect(cells).toHaveLength(42);
  });

  it('starts on a Saturday, matching the Iranian week', () => {
    const cells = monthGridDays('2026-08-23', '2026-09-21');
    expect(tehranWeekday(cells[0]!.date)).toBe(6); // 6 = Saturday
  });

  it('marks padding days from the neighbouring months as outside', () => {
    const cells = monthGridDays('2026-08-23', '2026-09-21');
    const inMonth = cells.filter((c) => c.inMonth);
    expect(inMonth[0]!.date).toBe('2026-08-23');
    expect(inMonth[inMonth.length - 1]!.date).toBe('2026-09-21');
    expect(cells.some((c) => !c.inMonth)).toBe(true);
  });
});

describe('endOfJalaliMonth', () => {
  it('finds the last day of a 31-day Jalali month', () => {
    // 1405-06-01 is 2026-08-23; Shahrivar has 31 days → 1405-06-31.
    expect(endOfJalaliMonth('2026-08-23')).toBe('2026-09-22');
  });

  it('is stable from any day inside the month', () => {
    expect(endOfJalaliMonth('2026-09-10')).toBe(endOfJalaliMonth('2026-08-23'));
  });
});
