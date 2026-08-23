import { faDigits } from '@/domain/money';

export interface BarRow {
  readonly key: string;
  readonly label: string;
  readonly value: number;
  /** Rendered at the end of the row — the value in its own units. */
  readonly valueLabel: string;
  /** A quieter second line; e.g. how many times it was booked. */
  readonly meta?: string;
}

/**
 * Ranked horizontal bars — top services by revenue.
 *
 * Bars rather than a pie, for the reason pies are usually wrong: the question
 * is "which of these is biggest, and by how much", and length on a common
 * baseline is the one encoding people read accurately. A pie asks them to
 * compare angles.
 *
 * The bar is scaled against the LARGEST row, not against the total. The rows
 * are the top ten of a longer list, so they do not sum to anything meaningful
 * and a share-of-total scale would silently overstate every one of them.
 */
export function BarList({ rows, emptyLabel }: { rows: readonly BarRow[]; emptyLabel: string }) {
  if (rows.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-(--color-text-faint)">
        {emptyLabel}
      </p>
    );
  }

  const max = Math.max(...rows.map((row) => row.value), 1);

  return (
    <ol className="flex flex-col gap-3">
      {rows.map((row, index) => (
        <li key={row.key} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="flex min-w-0 items-baseline gap-2">
              {/* The rank is stated, not implied by position alone — the list
                  is read aloud by a screen reader in an order it cannot
                  otherwise convey as a ranking. */}
              <span className="text-xs text-(--color-text-faint) [font-variant-numeric:tabular-nums]">
                {faDigits(index + 1)}
              </span>
              <span className="truncate text-sm text-(--color-text)">
                {row.label}
              </span>
            </span>
            <span className="flex-none text-sm font-semibold text-(--color-text) [font-variant-numeric:tabular-nums]">
              {row.valueLabel}
            </span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-(--color-inactive-bg)"
            role="presentation"
          >
            <div
              className="h-full rounded-full bg-(--color-accent)"
              style={{ width: `${Math.max((row.value / max) * 100, 2)}%` }}
            />
          </div>
          {row.meta && (
            <span className="text-xs text-(--color-text-faint)">{row.meta}</span>
          )}
        </li>
      ))}
    </ol>
  );
}
