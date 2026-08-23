import { useId, useMemo } from 'react';
import { lttb, type SeriesPoint } from '@/domain/downsample';
import { faDigits } from '@/domain/money';

export interface ChartSeries {
  readonly key: string;
  readonly label: string;
  /** One value per bucket, in the same order as `labels`. */
  readonly values: readonly number[];
  /**
   * Dash pattern for this series' stroke. Series are told apart by SHAPE
   * first and colour second — roughly one man in twelve cannot separate the
   * two accent hues, and a chart whose only legend is colour is unreadable
   * to them. Both are applied; neither is load-bearing alone.
   */
  readonly dash?: string;
  readonly tone: 'accent' | 'soft';
}

interface LineChartProps {
  labels: readonly string[];
  series: readonly ChartSeries[];
  /** Rendered under the value in the readout; e.g. «تومان». */
  unit?: string;
  format?: (value: number) => string;
  height?: number;
  emptyLabel: string;
}

/**
 * The viewBox width. The SVG scales to its container, so this is a coordinate
 * space rather than a pixel count — but it is also, deliberately, close to
 * the real rendered width on a phone, because it is what the series is
 * downsampled to. Sampling to far more points than the element can show is
 * the cost this is here to avoid.
 */
const VIEW_W = 340;
const PAD = { top: 8, right: 4, bottom: 18, left: 4 };

const TONE_STROKE = {
  accent: 'stroke-(--color-accent)',
  soft: 'stroke-(--color-text-faint)',
} as const;

/**
 * A hand-rolled multi-series line chart.
 *
 * No charting library — that is a locked constraint of this app (three
 * runtime dependencies, and none of them draws). It is also the right call
 * for what this actually needs to be: two polylines, an axis and a legend.
 * Recharts alone would roughly double the JS this dashboard ships, to draw
 * something that is a `path` element and a `map`.
 *
 * ── WHAT IS LOAD-BEARING HERE ─────────────────────────────────────────────
 *
 * 1. **Downsampled before it is drawn.** See `domain/downsample.ts`: a year
 *    of daily points into a 340-unit-wide path is more geometry than pixels.
 * 2. **Series differ by dash pattern as well as colour.**
 * 3. **A shared Y scale across series is refused.** Revenue in Rial and a
 *    booking count share no unit; plotting them on one axis makes the count
 *    a flat line at zero. Each series is normalised to its own range, and the
 *    chart therefore shows SHAPE, with the real numbers in the readout and
 *    the KPI row above. A shared axis here would be a chart that looks
 *    quantitative and is not.
 */
export function LineChart({
  labels,
  series,
  format = (value) => faDigits(value),
  height = 132,
  emptyLabel,
}: LineChartProps) {
  const titleId = useId();

  const paths = useMemo(() => {
    const innerW = VIEW_W - PAD.left - PAD.right;
    const innerH = height - PAD.top - PAD.bottom;

    return series.map((entry) => {
      const points: SeriesPoint[] = entry.values.map((y, x) => ({ x, y }));
      // One sample per horizontal unit is the most the chart can render
      // distinctly; asking for more would be geometry nobody can see.
      const kept = lttb(points, Math.min(points.length, Math.floor(innerW)));

      const max = Math.max(...entry.values, 0);
      const min = Math.min(...entry.values, 0);
      // A flat series has no range to normalise against. Drawing it down the
      // middle is honest — "this did not change" — where dividing by zero
      // would produce NaN and an invisible path.
      const span = max - min || 1;
      const lastX = Math.max(points.length - 1, 1);

      const d = kept
        .map((point, index) => {
          const x = PAD.left + (point.x / lastX) * innerW;
          const y = PAD.top + innerH - ((point.y - min) / span) * innerH;
          return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');

      return { entry, d, sampled: kept.length };
    });
  }, [series, height]);

  const isEmpty = series.every((entry) =>
    entry.values.every((value) => value === 0),
  );

  if (labels.length === 0 || isEmpty) {
    return (
      <p className="py-8 text-center text-sm text-(--color-text-faint)">
        {emptyLabel}
      </p>
    );
  }

  // Zero when a series is somehow empty. The chart is already showing its
  // empty state in that case, so this is a type-level fallback rather than a
  // rendering decision.
  const last = (entry: ChartSeries) =>
    entry.values[entry.values.length - 1] ?? 0;

  return (
    <figure className="flex flex-col gap-2">
      {/* The legend doubles as the readout for the latest bucket, so the
          chart answers "how much, most recently" without a hover — which is
          not a gesture a phone has. */}
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1">
        {series.map((entry) => (
          <span
            key={entry.key}
            className="flex items-center gap-1.5 text-xs text-(--color-text-soft)"
          >
            <svg
              width="16"
              height="8"
              viewBox="0 0 16 8"
              aria-hidden="true"
              className="flex-none"
            >
              <path
                d="M0,4 L16,4"
                className={TONE_STROKE[entry.tone]}
                strokeWidth="2"
                strokeDasharray={entry.dash}
              />
            </svg>
            {entry.label}
            <span className="font-semibold text-(--color-text) [font-variant-numeric:tabular-nums]">
              {format(last(entry))}
            </span>
          </span>
        ))}
      </figcaption>

      <svg
        viewBox={`0 0 ${VIEW_W} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-labelledby={titleId}
        preserveAspectRatio="none"
      >
        <title id={titleId}>
          {series.map((entry) => `${entry.label}: ${format(last(entry))}`).join('؛ ')}
        </title>
        {/* Baseline. Not an axis with ticks: the buckets are labelled below
            and a value axis would imply the two series share a scale. */}
        <path
          d={`M${PAD.left},${height - PAD.bottom} L${VIEW_W - PAD.right},${height - PAD.bottom}`}
          className="stroke-(--color-hair)"
          strokeWidth="1"
        />
        {paths.map(({ entry, d }) => (
          <path
            key={entry.key}
            d={d}
            fill="none"
            className={TONE_STROKE[entry.tone]}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={entry.dash}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>

      {/* First and last bucket only. Every label would be unreadable at this
          width, and a subset in the middle invites reading the wrong point. */}
      <div className="flex justify-between text-[0.7rem] text-(--color-text-faint)">
        <span>{labels[0]}</span>
        <span>{labels[labels.length - 1]}</span>
      </div>
    </figure>
  );
}
