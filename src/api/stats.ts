import { query, request } from '@/api/http';
import type {
  StatsBreakdown,
  StatsRangeQuery,
  StatsSummary,
  StatsTimeseries,
  TimeseriesQuery,
} from '@/api/types';

/**
 * The three stats endpoints (B1–B3), split from `providers.ts` because they
 * are one screen's worth of reads and nothing else calls them.
 *
 * All three take the same `from`/`to` Tehran **dates** — not instants. The
 * server resolves them against the Tehran wall clock and echoes back what it
 * resolved, which is what the screen renders in its header rather than the
 * dates it asked for: if a bound is clamped, the numbers belong to the
 * clamped range and a header showing the requested one would be lying about
 * what is on screen.
 */

export function getStatsSummary(
  params: StatsRangeQuery,
  signal?: AbortSignal,
): Promise<StatsSummary> {
  return request<StatsSummary>(
    `/providers/me/stats/summary${query({ ...params })}`,
    { auth: true, signal },
  );
}

export function getStatsTimeseries(
  params: TimeseriesQuery,
  signal?: AbortSignal,
): Promise<StatsTimeseries> {
  return request<StatsTimeseries>(
    `/providers/me/stats/timeseries${query({ ...params })}`,
    { auth: true, signal },
  );
}

export function getStatsBreakdown(
  params: StatsRangeQuery,
  signal?: AbortSignal,
): Promise<StatsBreakdown> {
  return request<StatsBreakdown>(
    `/providers/me/stats/breakdown${query({ ...params })}`,
    { auth: true, signal },
  );
}
