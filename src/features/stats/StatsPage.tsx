import { useMemo, useState } from 'react';
import {
  getStatsBreakdown,
  getStatsSummary,
  getStatsTimeseries,
} from '@/api/stats';
import { ApiError } from '@/api/errors';
import { useResource } from '@/application/resource';
import type {
  StatsBreakdown,
  StatsSummary,
  StatsTimeseries,
} from '@/api/types';
import { Callout, Card, CardTitle, Stat, StatGrid, Tabs } from '@/ui';
import { ErrorState } from '@/components/States';
import { Skeleton } from '@/components/Skeleton';
import { BarList, type BarRow } from '@/features/stats/BarList';
import { HourHistogram } from '@/features/stats/HourHistogram';
import { LineChart, type ChartSeries } from '@/features/stats/LineChart';
import { faDigits, formatToman, formatTomanCompact } from '@/domain/money';
import { addDays, jalaliDayMonth, todayInTehran } from '@/domain/time';
import { errorMessage, strings } from '@/lib/strings';

const S = strings.stats;

/**
 * The ranges offered, and the bucket each is drawn at.
 *
 * A year at daily granularity is 365 points behind a ~340-unit-wide chart —
 * `lttb` handles the drawing, but the transfer and the zero-fill are still
 * 365 objects. Weekly buckets past 90 days keep the payload proportionate to
 * what the chart can express, and a salon owner looking at a year is asking a
 * question about weeks anyway.
 */
const RANGES = [
  { value: '7', label: S.range7, days: 7, bucket: 'day' },
  { value: '30', label: S.range30, days: 30, bucket: 'day' },
  { value: '90', label: S.range90, days: 90, bucket: 'day' },
  { value: '365', label: S.range365, days: 365, bucket: 'week' },
] as const;

type RangeValue = (typeof RANGES)[number]['value'];

/** Basis points to a Persian percentage, with no float formatting anywhere. */
function bpToPercent(bp: number): string {
  return faDigits(Math.round(bp / 100));
}

/**
 * Phase 7 — the stats screen, replacing a shipped `Placeholder`.
 *
 * ── WHY THE CHART IS HAND-ROLLED ──────────────────────────────────────────
 *
 * Charting libraries are banned in this app and the ban is correct here
 * rather than merely inherited: the three visualisations on this screen are a
 * polyline, a row of scaled divs and 24 scaled divs. Recharts would roughly
 * double the dashboard's JS to draw them. See `LineChart` for the two things
 * that are genuinely non-trivial — downsampling, and refusing a shared axis.
 *
 * ── WHAT THIS SCREEN IS CAREFUL ABOUT ─────────────────────────────────────
 *
 * `grossRevenueRial` and `netEarnedRial` are the two numbers a provider will
 * confuse, and the gap between them is commission plus cancellation splits.
 * They sit next to each other with one sentence explaining the difference,
 * because the alternative is a support message every month.
 *
 * The date header renders the range the SERVER resolved, not the one that was
 * requested. If a bound is clamped, the numbers on screen belong to the
 * clamped range, and a header showing the request would misdescribe them.
 */
export function StatsPage() {
  const [range, setRange] = useState<RangeValue>('30');

  const selected = RANGES.find((entry) => entry.value === range) ?? RANGES[1];
  const { from, to } = useMemo(() => {
    const today = todayInTehran();
    return { from: addDays(today, -(selected.days - 1)), to: today };
  }, [selected.days]);

  const rangeKey = `${from}:${to}`;

  const summary = useResource<StatsSummary>(
    `/providers/me/stats/summary?${rangeKey}`,
    () => getStatsSummary({ from, to }),
    // The server already caches this for 60 s; matching that here means
    // switching tabs and coming back does not re-request inside its own
    // cache window.
    { staleMs: 60_000 },
  );

  const timeseries = useResource<StatsTimeseries>(
    `/providers/me/stats/timeseries?${rangeKey}:${selected.bucket}`,
    () => getStatsTimeseries({ from, to, bucket: selected.bucket }),
    { staleMs: 60_000 },
  );

  const breakdown = useResource<StatsBreakdown>(
    `/providers/me/stats/breakdown?${rangeKey}`,
    () => getStatsBreakdown({ from, to }),
    { staleMs: 60_000 },
  );

  const chart = useMemo(() => {
    const points = timeseries.data?.points ?? [];
    const labels = points.map((point) => jalaliDayMonth(point.bucket));
    const series: ChartSeries[] = [
      {
        key: 'bookings',
        label: S.trendBookings,
        values: points.map((point) => point.bookings),
        tone: 'accent',
      },
      {
        key: 'revenue',
        label: S.trendRevenue,
        // Dashed as well as a different hue — the two series must be
        // separable without colour vision.
        dash: '4 3',
        values: points.map((point) => point.revenueRial),
        tone: 'soft',
      },
    ];
    return { labels, series };
  }, [timeseries.data]);

  const topServices: BarRow[] = useMemo(
    () =>
      (breakdown.data?.topServices ?? []).map((service) => ({
        key: service.serviceId,
        label: service.serviceName,
        value: service.revenueRial,
        valueLabel: formatTomanCompact(service.revenueRial),
        meta: S.serviceBookings(faDigits(service.bookings)),
      })),
    [breakdown.data],
  );

  if (summary.error && !summary.data) {
    return (
      <ErrorState
        title={S.title}
        description={errorMessage(
          summary.error instanceof ApiError ? summary.error.code : 'UNKNOWN',
        )}
      />
    );
  }

  const data = summary.data;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h1>{S.title}</h1>
        {data && (
          <p className="text-sm text-(--color-text-soft)">
            {S.rangeResolved(jalaliDayMonth(data.from), jalaliDayMonth(data.to))}
          </p>
        )}
      </header>

      <Tabs
        items={RANGES.map((entry) => ({
          value: entry.value,
          label: entry.label,
        }))}
        value={range}
        onChange={setRange}
        label={S.rangeLabel}
      />

      {!data ? (
        <Skeleton className="h-40" />
      ) : (
        <>
          <StatGrid>
            <Stat label={S.bookings} value={faDigits(data.bookings)} />
            <Stat
              label={S.completed}
              value={faDigits(data.completed)}
              tone="positive"
              meta={`${S.completionRate} ${bpToPercent(data.completionRateBp)}٪`}
            />
            <Stat
              label={S.noShow}
              value={faDigits(data.noShow)}
              tone={data.noShow > 0 ? 'negative' : 'neutral'}
              meta={`${S.noShowRate} ${bpToPercent(data.noShowRateBp)}٪`}
            />
            <Stat label={S.cancelled} value={faDigits(data.cancelled)} />
          </StatGrid>

          <StatGrid>
            <Stat
              label={S.grossRevenue}
              value={formatToman(data.grossRevenueRial)}
            />
            <Stat
              label={S.netEarned}
              value={formatToman(data.netEarnedRial)}
              tone="accent"
            />
            <Stat
              label={S.averageTicket}
              value={formatToman(data.averageTicketRial)}
            />
          </StatGrid>

          <Callout tone="neutral">{S.revenueNote}</Callout>
        </>
      )}

      <Card>
        <CardTitle>{S.trendTitle}</CardTitle>
        {timeseries.data ? (
          <LineChart
            labels={chart.labels}
            series={chart.series}
            emptyLabel={S.empty}
            format={(value) =>
              value >= 1000 ? formatTomanCompact(value) : faDigits(value)
            }
          />
        ) : (
          <Skeleton className="h-32" />
        )}
      </Card>

      <Card>
        <CardTitle>{S.topServicesTitle}</CardTitle>
        {breakdown.data ? (
          <BarList rows={topServices} emptyLabel={S.topServicesEmpty} />
        ) : (
          <Skeleton className="h-32" />
        )}
      </Card>

      <Card>
        <CardTitle>{S.hoursTitle}</CardTitle>
        {breakdown.data ? (
          <HourHistogram
            // The server names the field `bookings`; the histogram is a
            // generic component and speaks in counts.
            counts={breakdown.data.hourHistogram.map((entry) => ({
              hour: entry.hour,
              count: entry.bookings,
            }))}
            emptyLabel={S.hoursEmpty}
          />
        ) : (
          <Skeleton className="h-28" />
        )}
      </Card>

      <Card>
        <CardTitle>{S.clientsTitle}</CardTitle>
        {data && breakdown.data ? (
          <div className="flex flex-col gap-3">
            <StatGrid>
              <Stat
                label={S.newClients}
                value={faDigits(data.newClientBookings)}
              />
              <Stat
                label={S.returningClients}
                value={faDigits(data.returningClientBookings)}
              />
              <Stat
                label={S.distinctClients}
                value={faDigits(breakdown.data.distinctClients)}
              />
              <Stat
                label={S.repeatRate}
                value={`${bpToPercent(breakdown.data.repeatClientRateBp)}٪`}
              />
            </StatGrid>
            <p className="text-xs text-(--color-text-faint)">
              {S.newClientNote}
            </p>
          </div>
        ) : (
          <Skeleton className="h-28" />
        )}
      </Card>
    </div>
  );
}

export default StatsPage;
