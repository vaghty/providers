import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Skeleton } from '@/components/Skeleton';
import { EmptyState, ErrorState } from '@/components/States';
import { ChevronEndIcon, ChevronStartIcon, CalendarIcon } from '@/components/icons';
import { useAgenda } from '@/features/calendar/useAgenda';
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
import { usePolling } from '@/lib/usePolling';
import { useConnectivity } from '@/lib/useConnectivity';
import { faDigits, formatToman } from '@/domain/money';
import { strings } from '@/lib/strings';
import {
  addDays,
  jalaliDayLabel,
  jalaliDayMonth,
  jalaliDayNumber,
  jalaliFullDate,
  minutesToTimeLabel,
  endOfJalaliMonth,
  jalaliMonthYear,
  startOfJalaliMonth,
  startOfWeek,
  tehranDateOf,
  tehranMinutesOfDay,
  tehranWeekday,
  todayInTehran,
} from '@/domain/time';
import type { ProviderReservation } from '@/api/types';
import { Button } from '@/ui';

type View = 'day' | 'week' | 'month';

const POLL_MS = 30_000;
const RULER_HEIGHT_REM = 42;

const TONE_STYLE: Record<
  ReturnType<typeof reservationTone>,
  { bg: string; fg: string; border: string }
> = {
  held: {
    bg: 'var(--color-held-bg)',
    fg: 'var(--color-held)',
    border: 'var(--color-held)',
  },
  confirmed: {
    bg: 'var(--color-accent-wash)',
    fg: 'var(--color-accent)',
    border: 'var(--color-accent)',
  },
  done: {
    bg: 'var(--color-success-bg)',
    fg: 'var(--color-success)',
    border: 'var(--color-success)',
  },
  missed: {
    bg: 'var(--color-reserved-bg)',
    fg: 'var(--color-reserved)',
    border: 'var(--color-reserved)',
  },
  cancelled: {
    bg: 'var(--color-inactive-bg)',
    fg: 'var(--color-inactive-text)',
    border: 'var(--color-inactive-line)',
  },
};

export function CalendarPage() {
  const [, navigate] = useLocation();
  const [view, setView] = useState<View>('day');
  const [anchor, setAnchor] = useState(todayInTehran());

  // The month view asks for whole WEEKS, not the Jalali month, because the
  // grid paints the padding cells from the neighbouring months too — and a
  // booking sitting in one of those cells that renders empty reads as a lost
  // booking. B6 refuses a range over 62 days; six weeks is 42.
  const monthStart = startOfJalaliMonth(anchor);
  const monthEnd = endOfJalaliMonth(anchor);
  const from =
    view === 'day'
      ? anchor
      : view === 'week'
        ? startOfWeek(anchor)
        : startOfWeek(monthStart);
  const to =
    view === 'day' ? anchor : view === 'week' ? addDays(from, 6) : addDays(from, 41);

  const agenda = useAgenda(from, to);
  // No realtime channel on the backend, and this screen sits open on a shop
  // counter all day — poll, but only while the tab is actually visible.
  // Paused while the API is unreachable — a counter tablet on flaky shop wifi
  // would otherwise fire a doomed request every interval all day. The hook
  // fires an immediate catch-up call the moment connectivity returns.
  const connectivity = useConnectivity();
  usePolling(agenda.refetch, POLL_MS, connectivity === 'online');

  // Plain derivation, not `useMemo`: `from` is now computed through a
  // three-way branch, and the React Compiler declines to preserve a manual
  // memo whose dependency it cannot prove stable — skipping optimisation for
  // the whole component. The compiler memoizes this correctly on its own.
  const days =
    view === 'day'
      ? [from]
      : Array.from({ length: 7 }, (_, i) => addDays(from, i));

  const step = view === 'day' ? 1 : 7;

  /** Paging the month moves a whole Jalali month, not 30 days — Jalali months
   *  are 29, 30 or 31 days long, so a fixed step drifts off the boundary
   *  after a few pages and the header stops matching the grid. */
  const pageMonth = (direction: 1 | -1) =>
    setAnchor(
      direction === 1
        ? addDays(monthEnd, 1)
        : startOfJalaliMonth(addDays(monthStart, -1)),
    );

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1>{strings.nav.calendar}</h1>
          <p className="mt-1 text-sm text-(--color-text-soft)">
            {view === 'day'
              ? jalaliDayLabel(from)
              : view === 'month'
                ? jalaliMonthYear(monthStart)
                : `${jalaliDayMonth(from)} تا ${jalaliDayMonth(to)}`}
          </p>
        </div>
        <SegmentedControl<View>
          ariaLabel="نمای تقویم"
          value={view}
          onChange={setView}
          segments={[
            { value: 'day', label: 'روز' },
            { value: 'week', label: 'هفته' },
            { value: 'month', label: 'ماه' },
          ]}
        />
      </header>

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          aria-label="بازه قبلی"
          onClick={() =>
            view === 'month' ? pageMonth(-1) : setAnchor(addDays(anchor, -step))
          }
        >
          <ChevronStartIcon />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setAnchor(todayInTehran())}
        >
          {strings.common.today}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          aria-label="بازه بعدی"
          onClick={() =>
            view === 'month' ? pageMonth(1) : setAnchor(addDays(anchor, step))
          }
        >
          <ChevronEndIcon />
        </Button>
        {agenda.loading && agenda.data && (
          <span className="ms-auto text-xs text-(--color-text-faint)">
            به‌روزرسانی…
          </span>
        )}
      </div>

      {agenda.error && (
        <div className="vg-panel">
          <ErrorState
            title="تقویم بارگذاری نشد"
            description={agenda.error}
            onRetry={agenda.refetch}
          />
        </div>
      )}

      {agenda.loading && !agenda.data && (
        <Skeleton className="h-96 w-full rounded-(--radius-lg)" />
      )}

      {agenda.data && view === 'month' && (
        <MonthGrid
          monthStart={monthStart}
          monthEnd={monthEnd}
          reservations={agenda.data.reservations}
          blockedDates={new Set(
            agenda.data.exceptions
              .filter((e) => e.type === 'day_off')
              .map((e) => e.date),
          )}
          onSelectDay={(date) => {
            setAnchor(date);
            setView('day');
          }}
        />
      )}

      {agenda.data && view !== 'month' && (
        <CalendarGrid
          days={days}
          reservations={agenda.data.reservations}
          workingHours={agenda.data.workingHours}
          blockedDates={new Set(
            agenda.data.exceptions
              .filter((e) => e.type === 'day_off')
              .map((e) => e.date),
          )}
          onSelect={(id) => navigate(`/bookings/${id}`)}
        />
      )}
    </div>
  );
}

function CalendarGrid({
  days,
  reservations,
  workingHours,
  blockedDates,
  onSelect,
}: {
  days: string[];
  reservations: ProviderReservation[];
  workingHours: { dayOfWeek: number; ranges: { id: string; startTime: string; endTime: string }[] }[];
  blockedDates: Set<string>;
  onSelect: (id: string) => void;
}) {
  const today = todayInTehran();

  // Cancelled bookings free their slot, so they are excluded from layout —
  // otherwise a day of cancellations renders as a wall of solid blocks.
  const byDay = useMemo(() => {
    const map = new Map<string, ProviderReservation[]>();
    for (const reservation of reservations) {
      if (!occupiesSlot(reservation.status)) continue;
      const date = tehranDateOf(new Date(reservation.startTime));
      const bucket = map.get(date);
      if (bucket) bucket.push(reservation);
      else map.set(date, [reservation]);
    }
    return map;
  }, [reservations]);

  const bounds = useMemo(() => {
    const ranges = days.flatMap((date) =>
      rangesForDay(workingHours, tehranWeekday(date)),
    );
    const events = reservations.filter((r) => occupiesSlot(r.status)).map((r) => ({
      startMin: tehranMinutesOfDay(new Date(r.startTime)),
      endMin: tehranMinutesOfDay(new Date(r.endTime)),
    }));
    return rulerBounds(ranges, events);
  }, [days, workingHours, reservations]);

  const marks = hourMarks(bounds);
  const totalBookings = [...byDay.values()].reduce((n, list) => n + list.length, 0);

  if (totalBookings === 0 && days.length === 1) {
    return (
      <div className="vg-panel">
        <EmptyState
          icon={<CalendarIcon />}
          title="نوبتی برای این روز ثبت نشده"
          description={
            blockedDates.has(days[0] ?? '')
              ? 'این روز را تعطیل کرده‌اید.'
              : 'وقتی مشتری از لینک شما نوبت بگیرد، همین‌جا نمایش داده می‌شود.'
          }
        />
      </div>
    );
  }

  return (
    <div className="vg-panel overflow-x-auto p-0">
      <div className="flex min-w-max">
        {/* Hour ruler */}
        <div
          className="relative w-14 shrink-0 border-e border-(--color-hair)"
          style={{ height: `${RULER_HEIGHT_REM}rem` }}
        >
          {marks.map((minute) => (
            <span
              key={minute}
              className="vg-num absolute -translate-y-1/2 pe-2 text-end text-[0.6875rem] text-(--color-text-faint)"
              style={{ top: `${offsetRatio(minute, bounds) * 100}%`, insetInlineEnd: 0 }}
            >
              {minutesToTimeLabel(minute)}
            </span>
          ))}
        </div>

        {days.map((date) => (
          <DayColumn
            key={date}
            date={date}
            isToday={date === today}
            single={days.length === 1}
            blocked={blockedDates.has(date)}
            workingRanges={rangesForDay(workingHours, tehranWeekday(date))}
            reservations={byDay.get(date) ?? []}
            bounds={bounds}
            marks={marks}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}

function DayColumn({
  date,
  isToday,
  single,
  blocked,
  workingRanges,
  reservations,
  bounds,
  marks,
  onSelect,
}: {
  date: string;
  isToday: boolean;
  single: boolean;
  blocked: boolean;
  workingRanges: { start: number; end: number }[];
  reservations: ProviderReservation[];
  bounds: { startMin: number; endMin: number };
  marks: number[];
  onSelect: (id: string) => void;
}) {
  const laid = useMemo(
    () =>
      layoutEvents(reservations, (r) => ({
        startMin: tehranMinutesOfDay(new Date(r.startTime)),
        endMin: tehranMinutesOfDay(new Date(r.endTime)),
      })),
    [reservations],
  );

  const nowMinutes = isToday ? tehranMinutesOfDay(new Date()) : null;
  const showNowLine =
    nowMinutes !== null &&
    nowMinutes >= bounds.startMin &&
    nowMinutes <= bounds.endMin;

  return (
    <div className={single ? 'min-w-0 flex-1' : 'w-40 shrink-0'}>
      <div className="sticky top-0 z-10 border-b border-(--color-hair) bg-(--color-surface) px-2 py-2 text-center">
        <p className="text-xs font-bold">
          {strings.weekday.long[tehranWeekday(date)]}
        </p>
        <p
          className={`vg-num text-xs ${isToday ? 'font-bold text-(--color-accent)' : 'text-(--color-text-faint)'}`}
        >
          {jalaliDayMonth(date)}
        </p>
      </div>

      <div
        className="relative border-e border-(--color-hair)"
        style={{ height: `${RULER_HEIGHT_REM}rem` }}
      >
        {/* Non-working time is hatched — the same visual language the clients
            app uses for unavailable slots. */}
        {blocked ? (
          <div className="vg-hatch absolute inset-0" />
        ) : (
          <NonWorkingBands ranges={workingRanges} bounds={bounds} />
        )}

        {marks.map((minute) => (
          <span
            key={minute}
            aria-hidden="true"
            className="absolute inset-x-0 border-t border-(--color-hair)"
            style={{ top: `${offsetRatio(minute, bounds) * 100}%` }}
          />
        ))}

        {laid.map((item) => {
          const tone = TONE_STYLE[reservationTone(item.event.status)];
          const top = offsetRatio(item.startMin, bounds) * 100;
          const height =
            (offsetRatio(item.endMin, bounds) - offsetRatio(item.startMin, bounds)) *
            100;
          const width = 100 / item.columns;

          return (
            <button
              key={item.event.id}
              type="button"
              onClick={() => onSelect(item.event.id)}
              aria-label={`${item.event.clientName ?? 'بدون نام'} — ${minutesToTimeLabel(item.startMin)} — ${strings.status[item.event.status]}`}
              className="absolute overflow-hidden rounded-(--radius-sm) border-s-2 px-1.5 py-1 text-start transition-[filter] duration-(--duration-fast) hover:brightness-95"
              style={{
                top: `${top}%`,
                height: `max(${height}%, 1.6rem)`,
                insetInlineStart: `${item.column * width}%`,
                width: `calc(${width}% - 2px)`,
                background: tone.bg,
                borderInlineStartColor: tone.border,
                color: tone.fg,
              }}
            >
              <span className="block truncate text-[0.6875rem] font-bold">
                {item.event.clientName ?? 'بدون نام'}
              </span>
              <span className="vg-num block truncate text-[0.625rem] opacity-80">
                {minutesToTimeLabel(item.startMin)}
                {single ? ` · ${formatToman(item.event.totalPriceRial)}` : ''}
              </span>
            </button>
          );
        })}

        {showNowLine && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 z-20 border-t-2 border-(--color-reserved)"
            style={{ top: `${offsetRatio(nowMinutes, bounds) * 100}%` }}
          >
            <span className="absolute -top-1 size-2 rounded-full bg-(--color-reserved)" />
          </span>
        )}
      </div>

      {single && (
        <p className="px-2 py-2 text-center text-xs text-(--color-text-faint)">
          {faDigits(reservations.length)} نوبت
        </p>
      )}
    </div>
  );
}

/** Renders the gaps between working ranges as hatched, unavailable bands. */
function NonWorkingBands({
  ranges,
  bounds,
}: {
  ranges: { start: number; end: number }[];
  bounds: { startMin: number; endMin: number };
}) {
  if (ranges.length === 0) {
    return <div className="vg-hatch absolute inset-0" />;
  }

  const bands: { start: number; end: number }[] = [];
  let cursor = bounds.startMin;
  for (const range of ranges) {
    if (range.start > cursor) bands.push({ start: cursor, end: range.start });
    cursor = Math.max(cursor, range.end);
  }
  if (cursor < bounds.endMin) bands.push({ start: cursor, end: bounds.endMin });

  return (
    <>
      {bands.map((band) => (
        <div
          key={`${band.start}-${band.end}`}
          className="vg-hatch absolute inset-x-0"
          style={{
            top: `${offsetRatio(band.start, bounds) * 100}%`,
            height: `${(offsetRatio(band.end, bounds) - offsetRatio(band.start, bounds)) * 100}%`,
          }}
        />
      ))}
    </>
  );
}

interface MonthGridProps {
  monthStart: string;
  monthEnd: string;
  reservations: ProviderReservation[];
  blockedDates: Set<string>;
  onSelectDay: (date: string) => void;
}

/**
 * The month at a glance: six whole weeks, Saturday-first, each cell carrying
 * a count and a load bar rather than the appointments themselves.
 *
 * ── WHY COUNTS AND NOT APPOINTMENTS ───────────────────────────────────────
 *
 * A month cell on a phone is about 44px wide. Anything rendered inside it is
 * either illegible or a lie by truncation — "۳ نوبت" is honest at that size
 * and a stack of three clipped client names is not. The cell's job is to say
 * which days are busy; tapping one switches to the day view, which is the
 * surface that can actually show them.
 *
 * ── WHY OCCUPIED, NOT TOTAL ───────────────────────────────────────────────
 *
 * Cancelled bookings free their time. Counting them would paint a full-looking
 * month over a week the provider could still fill, which is the opposite of
 * what someone opens this view to find out. `occupiesSlot` is the same
 * predicate the day and week grids use, so the three views cannot disagree
 * about what "busy" means.
 */
function MonthGrid({
  monthStart,
  monthEnd,
  reservations,
  blockedDates,
  onSelectDay,
}: MonthGridProps) {
  const today = todayInTehran();

  // ONE pass over the month's reservations, then a Map lookup per cell —
  // rather than 42 filters over the same array. See `bucketByTehranDay`.
  const byDay = useMemo(
    () => bucketByTehranDay(reservations.filter((r) => occupiesSlot(r.status))),
    [reservations],
  );

  const cells = useMemo(
    () => monthGridDays(monthStart, monthEnd),
    [monthStart, monthEnd],
  );

  // The busiest day sets the scale, so the bars answer "which days are the
  // heavy ones" rather than being measured against a number nobody has.
  const busiest = useMemo(() => {
    let max = 0;
    for (const bucket of byDay.values()) max = Math.max(max, bucket.length);
    return max;
  }, [byDay]);

  return (
    <div className="vg-panel p-2">
      <div
        role="grid"
        aria-label={strings.month.gridLabel}
        className="grid grid-cols-7 gap-1"
      >
        {/* Saturday-first header. `startOfWeek` returns a Saturday, and
            `tehranWeekday` indexes 0=Sunday, so the labels are read off the
            actual dates rather than a hand-rolled rotation that would be one
            place for the week to start on the wrong day. */}
        {cells.slice(0, 7).map((cell) => (
          <div
            key={`h-${cell.date}`}
            role="columnheader"
            className="pb-1 text-center text-(length:--text-2xs) text-(--color-text-faint)"
          >
            {strings.weekday.short[tehranWeekday(cell.date)]}
          </div>
        ))}

        {cells.map((cell) => {
          const count = byDay.get(cell.date)?.length ?? 0;
          const blocked = blockedDates.has(cell.date);
          const isToday = cell.date === today;
          return (
            <button
              key={cell.date}
              type="button"
              role="gridcell"
              onClick={() => onSelectDay(cell.date)}
              // The full sentence, because the cell's visual content is a
              // number and a bar — neither of which reads as a date, a count
              // or a closure to a screen reader.
              aria-label={`${jalaliFullDate(cell.date)}${
                blocked
                  ? ` — ${strings.month.dayOff}`
                  : count > 0
                    ? ` — ${strings.month.bookingCount(faDigits(count))}`
                    : ` — ${strings.month.noBookings}`
              }`}
              className={[
                'flex min-h-14 flex-col items-center gap-1 rounded-(--radius-sm) p-1 transition-colors',
                cell.inMonth
                  ? 'text-(--color-text)'
                  : 'text-(--color-text-faint)',
                isToday
                  ? 'ring-1 ring-(--color-accent)'
                  : 'hover:bg-(--color-surface-sunken)',
              ].join(' ')}
            >
              <span className="text-(length:--text-2xs) [font-variant-numeric:tabular-nums]">
                {faDigits(jalaliDayNumber(cell.date))}
              </span>

              {blocked ? (
                // A closed day is named, not merely greyed — colour alone is
                // not a status signal, and "grey" is also what an out-of-month
                // padding cell looks like.
                <span className="text-(length:--text-2xs) text-(--color-text-faint)">
                  {strings.month.dayOffShort}
                </span>
              ) : count > 0 ? (
                <>
                  <span className="text-(length:--text-2xs) font-bold [font-variant-numeric:tabular-nums]">
                    {faDigits(count)}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-1 w-full rounded-full bg-(--color-accent)"
                    style={{
                      // Never thinner than 20%, so one booking is visible
                      // rather than a hairline that reads as an empty day.
                      inlineSize: `${Math.max(20, (count / Math.max(1, busiest)) * 100)}%`,
                    }}
                  />
                </>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
