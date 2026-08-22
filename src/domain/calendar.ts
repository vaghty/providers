import {
  addDays,
  apiTimeToMinutes,
  startOfWeek,
  tehranDateOf,
} from '@/domain/time';

/**
 * The shapes this module reasons about, declared locally.
 *
 * `domain/` is the layer that must not know an HTTP client exists — that is
 * what makes its rules testable without one and what stops a DTO change
 * rippling into pure arithmetic. The API responses happen to be shaped like
 * these, and structural typing means they satisfy the parameters with no
 * adapter, but the dependency runs from the caller inwards, never outwards.
 */

/** A half-open opening window on one weekday, as `HH:mm` local times. */
export interface WorkingHoursRange {
  /**
   * Optional here on purpose. The API gives every range a server-side id and
   * this module does not use it — but an object literal carrying one has to
   * still be assignable, or every caller would need a cast to hand the domain
   * the data it already has.
   */
  id?: string;
  startTime: string;
  endTime: string;
}

/** 0 = Sunday … 6 = Saturday, matching `tehranWeekday` in domain/time.ts. */
export interface WorkingHoursDay {
  dayOfWeek: number;
  ranges: WorkingHoursRange[];
}

/**
 * The reservation lifecycle.
 *
 * Restated as a literal union rather than widened to `string`: the switches
 * below are exhaustive, and exhaustiveness is the whole point — adding a
 * status on the server should be a compile error at every place that decides
 * whether a booking occupies a slot or what colour it is, not a silent
 * fall-through to a default.
 */
export type ReservationStatus =
  | 'held'
  | 'confirmed'
  | 'completed'
  | 'no_show_client'
  | 'no_show_provider'
  | 'cancelled_client'
  | 'cancelled_provider';

/** The parts of a reservation this module's layout maths reads. */
export interface CalendarReservation {
  id: string;
  status: ReservationStatus;
  startTime: string;
  endTime: string;
}

/**
 * Pure geometry for the calendar. React-free and fetch-free on purpose:
 * overlap layout and ruler bounds are exactly the logic that is painful to
 * debug through a rendered component, and trivial to pin with a unit test.
 *
 * All minute values are minutes past Tehran midnight.
 */

export interface PositionedEvent<T> {
  event: T;
  startMin: number;
  endMin: number;
  /** Which of `columns` this event occupies (0-based). */
  column: number;
  /** How many columns the overlapping cluster needed. */
  columns: number;
}

export interface RulerBounds {
  startMin: number;
  endMin: number;
}

const DEFAULT_BOUNDS: RulerBounds = { startMin: 8 * 60, endMin: 20 * 60 };
const HOUR = 60;

/**
 * The vertical extent of the day view: the provider's working hours, widened
 * to cover any booking that falls outside them (an appointment the provider
 * can no longer see is worse than a slightly taller ruler), padded to whole
 * hours, and clamped to the day.
 */
export function rulerBounds(
  workingRanges: { start: number; end: number }[],
  events: { startMin: number; endMin: number }[],
): RulerBounds {
  const candidates = [
    ...workingRanges.map((r) => r.start),
    ...workingRanges.map((r) => r.end),
    ...events.map((e) => e.startMin),
    ...events.map((e) => e.endMin),
  ];

  if (candidates.length === 0) return DEFAULT_BOUNDS;

  const min = Math.min(...candidates);
  const max = Math.max(...candidates);

  return {
    startMin: Math.max(0, Math.floor(min / HOUR) * HOUR - HOUR),
    endMin: Math.min(24 * HOUR, Math.ceil(max / HOUR) * HOUR + HOUR),
  };
}

/** Hour marks to label down the ruler. */
export function hourMarks({ startMin, endMin }: RulerBounds): number[] {
  const marks: number[] = [];
  for (let m = Math.ceil(startMin / HOUR) * HOUR; m <= endMin; m += HOUR) {
    marks.push(m);
  }
  return marks;
}

/** Fractional offset (0–1) of a minute within the ruler, for CSS `top`. */
export function offsetRatio(minute: number, bounds: RulerBounds): number {
  const span = bounds.endMin - bounds.startMin;
  if (span <= 0) return 0;
  return (minute - bounds.startMin) / span;
}

/**
 * Assigns overlapping events to side-by-side columns.
 *
 * Events are grouped into clusters of mutual overlap; within a cluster each
 * event takes the first column whose last event has already ended. The whole
 * cluster then shares one column count so the widths line up — computing the
 * count per-event instead produces ragged, mismatched blocks.
 */
export function layoutEvents<T>(
  events: T[],
  getRange: (event: T) => { startMin: number; endMin: number },
): PositionedEvent<T>[] {
  const items = events
    .map((event) => ({ event, ...getRange(event) }))
    .sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);

  const positioned: PositionedEvent<T>[] = [];
  let cluster: PositionedEvent<T>[] = [];
  let columnEnds: number[] = [];

  function flushCluster() {
    const width = columnEnds.length;
    for (const item of cluster) item.columns = width;
    positioned.push(...cluster);
    cluster = [];
    columnEnds = [];
  }

  for (const item of items) {
    // A cluster ends when an event starts at or after every open column's end.
    if (cluster.length > 0 && columnEnds.every((end) => end <= item.startMin)) {
      flushCluster();
    }

    let column = columnEnds.findIndex((end) => end <= item.startMin);
    if (column === -1) {
      column = columnEnds.length;
      columnEnds.push(item.endMin);
    } else {
      columnEnds[column] = item.endMin;
    }

    cluster.push({
      event: item.event,
      startMin: item.startMin,
      endMin: item.endMin,
      column,
      columns: 1,
    });
  }

  flushCluster();
  return positioned;
}

/** Working ranges for one weekday, as minute pairs. */
export function rangesForDay(
  workingHours: WorkingHoursDay[],
  dayOfWeek: number,
): { start: number; end: number }[] {
  const day = workingHours.find((d) => d.dayOfWeek === dayOfWeek);
  if (!day) return [];
  return day.ranges
    .map((r) => ({
      start: apiTimeToMinutes(r.startTime),
      end: apiTimeToMinutes(r.endTime),
    }))
    .sort((a, b) => a.start - b.start);
}

/** Statuses that still occupy a slot. Cancellations free the time and must
 *  not render as a solid block, or the provider sees a full day that is not. */
export function occupiesSlot(status: CalendarReservation['status']): boolean {
  switch (status) {
    case 'held':
    case 'confirmed':
    case 'completed':
    case 'no_show_client':
    case 'no_show_provider':
      return true;
    case 'cancelled_client':
    case 'cancelled_provider':
      return false;
  }
}

export function reservationTone(
  status: CalendarReservation['status'],
): 'held' | 'confirmed' | 'done' | 'missed' | 'cancelled' {
  switch (status) {
    case 'held':
      return 'held';
    case 'confirmed':
      return 'confirmed';
    case 'completed':
      return 'done';
    case 'no_show_client':
    case 'no_show_provider':
      return 'missed';
    case 'cancelled_client':
    case 'cancelled_provider':
      return 'cancelled';
  }
}

/**
 * Buckets reservations by the Tehran calendar day they start on.
 *
 * ── WHY ONE PASS, AND WHY IT IS NOT A MICRO-OPTIMISATION ──────────────────
 *
 * The month grid renders 42 cells. The obvious shape is a `.filter()` inside
 * the cell, which is 42 passes over the month's reservations — for a busy
 * provider, 42 × ~400. That is enough to be felt as a stutter when paging
 * between months on the mid-range Android this app targets, and it grows with
 * exactly the providers who matter most. One pass, then a `Map` lookup per
 * cell, is the same code length and does not.
 *
 * ── AND WHY THE KEY IS A TEHRAN DAY STRING ────────────────────────────────
 *
 * Not `new Date(startTime).getUTCDate()`, and not a weekday derived with
 * `getUTCDay()`. A Tehran day begins at 20:30 UTC the day before, so both
 * report the previous day for every appointment before 03:30 local — which is
 * to say every appointment, since salons do not open at 04:00. `tehranDateOf`
 * is the only correct reading, and it is why this lives in `domain/` beside
 * the rest of the timezone logic rather than inline in the component.
 */
export function bucketByTehranDay<T extends { startTime: string }>(
  items: readonly T[],
): Map<string, T[]> {
  const byDay = new Map<string, T[]>();
  for (const item of items) {
    const key = tehranDateOf(new Date(item.startTime));
    const bucket = byDay.get(key);
    if (bucket) bucket.push(item);
    else byDay.set(key, [item]);
  }
  return byDay;
}

/**
 * The 42 day-cells of a month grid: whole weeks, Saturday-first, padded into
 * the neighbouring months so every row is seven cells.
 *
 * Six rows always, rather than five when the month happens to fit. A grid
 * that changes height between months makes the whole page jump under the
 * thumb as the provider pages through it.
 */
export function monthGridDays(
  monthStart: string,
  monthEnd: string,
): { date: string; inMonth: boolean }[] {
  const firstCell = startOfWeek(monthStart);
  const cells: { date: string; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i += 1) {
    const date = addDays(firstCell, i);
    cells.push({ date, inMonth: date >= monthStart && date <= monthEnd });
  }
  return cells;
}
