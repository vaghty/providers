import type { PutWorkingHoursPayload, WorkingHoursDay } from '@/api/types';
import { apiTimeToMinutes, minutesToApiTime } from '@/lib/time';

/**
 * Pure model behind the weekly-hours editor. React-free and fetch-free so the
 * overlap and ordering rules can be tested directly — the backend enforces
 * them with a Postgres EXCLUDE constraint, and discovering a violation only
 * after a failed PUT is a poor way to learn.
 *
 * `dayOfWeek` is 0 = Sunday … 6 = Saturday, matching both the backend and
 * `tehranWeekday` in lib/time.ts.
 */

export interface DraftRange {
  /** Minutes past Tehran midnight. */
  start: number;
  end: number;
}

export type WeekDraft = DraftRange[][];

/** Saturday-first display order over a Sunday-indexed array. */
export const DISPLAY_ORDER = [6, 0, 1, 2, 3, 4, 5] as const;

export const DEFAULT_RANGE: DraftRange = { start: 9 * 60, end: 18 * 60 };

export function emptyWeek(): WeekDraft {
  return Array.from({ length: 7 }, () => []);
}

export function fromApi(days: WorkingHoursDay[]): WeekDraft {
  const draft = emptyWeek();
  for (const day of days) {
    const bucket = draft[day.dayOfWeek];
    if (!bucket) continue;
    for (const range of day.ranges) {
      bucket.push({
        start: apiTimeToMinutes(range.startTime),
        end: apiTimeToMinutes(range.endTime),
      });
    }
    bucket.sort((a, b) => a.start - b.start);
  }
  return draft;
}

export function toPayload(draft: WeekDraft): PutWorkingHoursPayload {
  const ranges: PutWorkingHoursPayload['ranges'] = [];
  draft.forEach((dayRanges, dayOfWeek) => {
    for (const range of dayRanges) {
      ranges.push({
        dayOfWeek,
        startTime: minutesToApiTime(range.start),
        endTime: minutesToApiTime(range.end),
      });
    }
  });
  return { ranges };
}

/** Indices of ranges that overlap another range on the same day, or are
 *  inverted. Returned per-day so the editor can mark the offending rows. */
export function invalidRanges(dayRanges: DraftRange[]): Set<number> {
  const invalid = new Set<number>();
  dayRanges.forEach((range, index) => {
    if (range.end <= range.start) invalid.add(index);
    dayRanges.forEach((other, otherIndex) => {
      if (index === otherIndex) return;
      // Touching endpoints are fine — 09:00–12:00 and 12:00–18:00 do not
      // overlap. Only a strict crossing counts.
      if (range.start < other.end && other.start < range.end) {
        invalid.add(index);
        invalid.add(otherIndex);
      }
    });
  });
  return invalid;
}

export function weekHasErrors(draft: WeekDraft): boolean {
  return draft.some((day) => invalidRanges(day).size > 0);
}

export function totalOpenMinutes(draft: WeekDraft): number {
  return draft.reduce(
    (sum, day) => sum + day.reduce((s, r) => s + (r.end - r.start), 0),
    0,
  );
}

/** Copies one day's ranges onto every other day. */
export function copyDayToAll(draft: WeekDraft, sourceDay: number): WeekDraft {
  const source = draft[sourceDay] ?? [];
  return draft.map(() => source.map((range) => ({ ...range })));
}

export function addRange(draft: WeekDraft, dayOfWeek: number): WeekDraft {
  return draft.map((day, index) => {
    if (index !== dayOfWeek) return day;
    const last = day[day.length - 1];
    // Opening a closed day means a full working day — that is what the
    // provider almost always wants. A *second* range is a split shift, so it
    // gets a short block starting after the first, clamped inside the day.
    if (!last) return [...day, { ...DEFAULT_RANGE }];
    const start = Math.min(last.end + 60, 22 * 60);
    return [...day, { start, end: Math.min(start + 180, 24 * 60) }];
  });
}

export function removeRange(
  draft: WeekDraft,
  dayOfWeek: number,
  rangeIndex: number,
): WeekDraft {
  return draft.map((day, index) =>
    index === dayOfWeek ? day.filter((_, i) => i !== rangeIndex) : day,
  );
}

export function updateRange(
  draft: WeekDraft,
  dayOfWeek: number,
  rangeIndex: number,
  patch: Partial<DraftRange>,
): WeekDraft {
  return draft.map((day, index) =>
    index === dayOfWeek
      ? day.map((range, i) => (i === rangeIndex ? { ...range, ...patch } : range))
      : day,
  );
}
