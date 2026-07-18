import { describe, expect, it } from 'vitest';
import {
  addRange,
  copyDayToAll,
  emptyWeek,
  fromApi,
  invalidRanges,
  removeRange,
  toPayload,
  totalOpenMinutes,
  updateRange,
  weekHasErrors,
  type WeekDraft,
} from '@/features/schedule/weekModel';

function weekWith(dayOfWeek: number, ranges: { start: number; end: number }[]) {
  const draft = emptyWeek();
  draft[dayOfWeek] = ranges;
  return draft;
}

describe('fromApi / toPayload', () => {
  it('round-trips a week without drift', () => {
    const draft = weekWith(6, [
      { start: 540, end: 720 },
      { start: 780, end: 1080 },
    ]);
    expect(fromApi(toPayloadAsDays(draft))).toEqual(draft);
  });

  it('maps minutes to HH:mm', () => {
    const payload = toPayload(weekWith(0, [{ start: 570, end: 1125 }]));
    expect(payload.ranges).toEqual([
      { dayOfWeek: 0, startTime: '09:30', endTime: '18:45' },
    ]);
  });

  it('produces an empty ranges array for a fully closed week, which is valid', () => {
    expect(toPayload(emptyWeek()).ranges).toEqual([]);
  });

  it('sorts each day chronologically regardless of API order', () => {
    const draft = fromApi([
      {
        dayOfWeek: 6,
        ranges: [
          { id: 'b', startTime: '14:00', endTime: '18:00' },
          { id: 'a', startTime: '09:00', endTime: '12:00' },
        ],
      },
    ]);
    expect(draft[6]).toEqual([
      { start: 540, end: 720 },
      { start: 840, end: 1080 },
    ]);
  });
});

/** Helper: express a draft in the API's day-grouped shape. */
function toPayloadAsDays(draft: WeekDraft) {
  return draft.map((ranges, dayOfWeek) => ({
    dayOfWeek,
    ranges: ranges.map((r, i) => ({
      id: String(i),
      startTime: `${String(Math.floor(r.start / 60)).padStart(2, '0')}:${String(r.start % 60).padStart(2, '0')}`,
      endTime: `${String(Math.floor(r.end / 60)).padStart(2, '0')}:${String(r.end % 60).padStart(2, '0')}`,
    })),
  }));
}

describe('invalidRanges', () => {
  it('accepts non-overlapping ranges', () => {
    expect(
      invalidRanges([
        { start: 540, end: 720 },
        { start: 840, end: 1080 },
      ]).size,
    ).toBe(0);
  });

  it('accepts ranges that merely touch — 09:00–12:00 and 12:00–18:00 do not overlap', () => {
    expect(
      invalidRanges([
        { start: 540, end: 720 },
        { start: 720, end: 1080 },
      ]).size,
    ).toBe(0);
  });

  it('flags both sides of a genuine overlap', () => {
    const invalid = invalidRanges([
      { start: 540, end: 800 },
      { start: 700, end: 1080 },
    ]);
    expect([...invalid].sort()).toEqual([0, 1]);
  });

  it('flags an inverted range', () => {
    expect(invalidRanges([{ start: 1080, end: 540 }]).has(0)).toBe(true);
  });

  it('flags a zero-length range', () => {
    expect(invalidRanges([{ start: 540, end: 540 }]).has(0)).toBe(true);
  });

  it('flags a range fully contained in another', () => {
    const invalid = invalidRanges([
      { start: 540, end: 1080 },
      { start: 600, end: 700 },
    ]);
    expect(invalid.size).toBe(2);
  });
});

describe('weekHasErrors', () => {
  it('is false for a clean week', () => {
    expect(weekHasErrors(weekWith(6, [{ start: 540, end: 1080 }]))).toBe(false);
  });

  it('is true when any day is invalid', () => {
    expect(
      weekHasErrors(
        weekWith(2, [
          { start: 540, end: 800 },
          { start: 700, end: 900 },
        ]),
      ),
    ).toBe(true);
  });
});

describe('mutations', () => {
  it('adds a first range at the sensible default', () => {
    expect(addRange(emptyWeek(), 6)[6]).toEqual([{ start: 540, end: 1080 }]);
  });

  it('adds a following range after the previous one', () => {
    const draft = addRange(weekWith(6, [{ start: 540, end: 720 }]), 6);
    expect(draft[6]?.[1]?.start).toBe(780);
  });

  it('never lets an added range spill past midnight', () => {
    const draft = addRange(weekWith(6, [{ start: 1200, end: 1400 }]), 6);
    const added = draft[6]?.[1];
    expect(added?.end).toBeLessThanOrEqual(1440);
  });

  it('removes only the targeted range', () => {
    const draft = removeRange(
      weekWith(6, [
        { start: 540, end: 720 },
        { start: 840, end: 1080 },
      ]),
      6,
      0,
    );
    expect(draft[6]).toEqual([{ start: 840, end: 1080 }]);
  });

  it('updates one field without disturbing the other', () => {
    const draft = updateRange(weekWith(6, [{ start: 540, end: 1080 }]), 6, 0, {
      end: 1200,
    });
    expect(draft[6]?.[0]).toEqual({ start: 540, end: 1200 });
  });

  it('does not mutate the input draft', () => {
    const original = weekWith(6, [{ start: 540, end: 1080 }]);
    updateRange(original, 6, 0, { end: 1200 });
    expect(original[6]?.[0]?.end).toBe(1080);
  });

  it('copies a day across the whole week by value, not by reference', () => {
    const draft = copyDayToAll(weekWith(6, [{ start: 540, end: 1080 }]), 6);
    expect(draft.every((day) => day.length === 1)).toBe(true);
    expect(draft[0]).not.toBe(draft[1]);
  });
});

describe('totalOpenMinutes', () => {
  it('sums every range across the week', () => {
    const draft = copyDayToAll(weekWith(6, [{ start: 540, end: 1080 }]), 6);
    expect(totalOpenMinutes(draft)).toBe(7 * 540);
  });

  it('is zero for a closed week', () => {
    expect(totalOpenMinutes(emptyWeek())).toBe(0);
  });
});
