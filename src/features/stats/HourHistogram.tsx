import { faDigits } from '@/domain/money';
import { strings } from '@/lib/strings';

/**
 * Bookings by hour of the Tehran day — where the busy hours actually are.
 *
 * Rendered as 24 columns rather than as a colour-intensity heatmap. A heat
 * strip encodes the whole answer in hue, which fails the app's own rule that
 * status is never communicated by colour alone, and it fails hardest at
 * exactly the comparison this exists for: telling a busy hour from a slightly
 * busier one. Height on a shared baseline is read accurately by everyone.
 *
 * All 24 hours are always drawn — the server densifies the histogram for this
 * reason. A chart that omitted empty hours would silently change width with
 * the data, and "we are dead at 3pm" is a finding, not a gap.
 */
export function HourHistogram({
  counts,
  emptyLabel,
}: {
  counts: readonly { hour: number; count: number }[];
  emptyLabel: string;
}) {
  const max = Math.max(...counts.map((entry) => entry.count), 0);

  if (max === 0) {
    return (
      <p className="py-6 text-center text-sm text-(--color-text-faint)">
        {emptyLabel}
      </p>
    );
  }

  const busiest = counts.reduce((best, entry) =>
    entry.count > best.count ? entry : best,
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-24 items-end gap-[2px]" role="list">
        {counts.map((entry) => {
          const isBusiest = entry.hour === busiest.hour;
          return (
            <div
              key={entry.hour}
              role="listitem"
              aria-label={strings.stats.hourBookings(entry.hour, entry.count)}
              // A zero hour still gets a visible sliver, so the row reads as
              // 24 hours with nothing in some of them rather than as a chart
              // that stops early.
              className="flex flex-1 flex-col justify-end"
            >
              <div
                className={
                  isBusiest
                    ? 'rounded-t-[2px] bg-(--color-accent)'
                    : 'rounded-t-[2px] bg-(--color-inactive-bg)'
                }
                style={{
                  height: `${Math.max((entry.count / max) * 100, 3)}%`,
                }}
              />
            </div>
          );
        })}
      </div>

      <div className="flex justify-between text-[0.7rem] text-(--color-text-faint) [font-variant-numeric:tabular-nums]">
        <span>{faDigits('۰۰')}</span>
        <span>{faDigits(12)}</span>
        <span>{faDigits(23)}</span>
      </div>

      {/* The finding, in words. The tallest bar is only obvious to someone
          who can see it, and the whole point of the panel is one sentence. */}
      <p className="text-xs text-(--color-text-soft)">
        {strings.stats.busiestHour(busiest.hour, busiest.count)}
      </p>
    </div>
  );
}
