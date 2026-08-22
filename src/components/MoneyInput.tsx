import { useId } from 'react';
import { faDigits, toLatinDigits, tomanToRial } from '@/domain/money';
import { tomanInWords } from '@/domain/numberWords';

/**
 * Faces the user in Toman, emits Rial to the API.
 *
 * This is the only component in the app that multiplies by 10, mirroring
 * `formatToman` as the only place that divides. Keeping both conversions to
 * exactly one site each is what makes a silent 10× money bug reviewable
 * instead of invisible.
 */

/** Digits-only Toman string → Rial. Exported for direct unit testing. */
export function parseTomanInput(raw: string): number | null {
  const digits = toLatinDigits(raw).replace(/[^\d]/g, '');
  if (digits === '') return null;
  return tomanToRial(Number(digits));
}

/** Rial → the grouped Persian-digit Toman string shown in the field. */
export function formatTomanInput(rial: number | null): string {
  if (rial === null) return '';
  return faDigits(new Intl.NumberFormat('en-US').format(Math.floor(rial / 10)));
}

export interface MoneyInputProps {
  label: string;
  hint?: string;
  error?: string;
  /** Value in Rial, matching the API. `null` means empty. */
  valueRial: number | null;
  onChange: (rial: number | null) => void;
  required?: boolean;
  disabled?: boolean;
}

export function MoneyInput({
  label,
  hint,
  error,
  valueRial,
  onChange,
  required,
  disabled,
}: MoneyInputProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
        {required && (
          <span className="text-(--color-danger)" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          // Not type="number": it would reject the grouped separators and the
          // Persian digits a fa-IR keyboard produces.
          type="text"
          inputMode="numeric"
          dir="ltr"
          value={formatTomanInput(valueRial)}
          onChange={(event) => onChange(parseTomanInput(event.target.value))}
          disabled={disabled}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            [
              valueRial !== null ? `${id}-words` : null,
              error ? `${id}-error` : hint ? `${id}-hint` : null,
            ]
              .filter(Boolean)
              .join(' ') || undefined
          }
          className="vg-num h-10 w-full rounded-(--radius-md) border border-(--color-border) bg-(--color-surface) px-3 pe-16 text-end transition-colors duration-(--duration-fast) ease-(--ease) hover:border-(--color-accent)/40 disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:border-(--color-danger)"
        />
        <span className="pointer-events-none absolute end-3 text-xs font-bold text-(--color-text-soft)">
          تومان
        </span>
      </div>
      {/* The amount spelled out. Digits are where an extra zero hides —
          «۲۵۰۰۰۰۰» and «۲۵۰۰۰۰» look almost identical, and the difference is
          a 10× mispriced service. Words give a second, structurally different
          reading of the same number. */}
      {valueRial !== null && (
        <p
          id={`${id}-words`}
          aria-live="polite"
          className="text-xs font-bold text-(--color-accent)"
        >
          {tomanInWords(valueRial)}
        </p>
      )}

      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-(--color-danger)">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-xs text-(--color-text-soft)">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
