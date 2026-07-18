const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function faDigits(value: string | number): string {
  return String(value).replace(
    /[0-9]/g,
    (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit,
  );
}

/** Normalizes both Persian and Arabic-Indic digits to latin, so anything the
 *  user types can be validated and sent to the API. */
export function toLatinDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const persian = PERSIAN_DIGITS.indexOf(digit);
    if (persian !== -1) return String(persian);
    const arabic = ARABIC_INDIC_DIGITS.indexOf(digit);
    return arabic !== -1 ? String(arabic) : digit;
  });
}

/**
 * The only place Rial→Toman division (÷10) happens in this app.
 * The backend stores and returns Rial everywhere; users think in Toman.
 * A second division site is how you ship a silent 10× money bug.
 */
export function formatToman(rial: number): string {
  return `${new Intl.NumberFormat('fa-IR').format(Math.floor(rial / 10))} تومان`;
}

/** Toman figure without the unit — for table cells and chart axes where the
 *  unit is stated once in the header. */
export function tomanValue(rial: number): string {
  return new Intl.NumberFormat('fa-IR').format(Math.floor(rial / 10));
}

/**
 * The inverse, and the only place Toman→Rial multiplication happens.
 * Used exclusively by MoneyInput, which faces the user in Toman and emits
 * Rial to the API.
 */
export function tomanToRial(toman: number): number {
  return Math.round(toman * 10);
}

/** Compact Toman for KPI tiles: ۱٫۲ م instead of ۱٬۲۰۰٬۰۰۰.
 *
 *  Formats through `Intl` rather than `toFixed` + `faDigits`, because
 *  `toFixed` emits an ASCII period and `faDigits` only maps digits — the
 *  result would render «۱.۲» with a latin decimal point in a Persian string.
 *  `Intl` also drops a trailing .0 on its own. */
export function formatTomanCompact(rial: number): string {
  const toman = Math.floor(rial / 10);
  const compact = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 });
  if (toman >= 1_000_000) return `${compact.format(toman / 1_000_000)} م`;
  if (toman >= 1_000) return `${compact.format(Math.round(toman / 1_000))} هـ`;
  return faDigits(toman);
}

export function formatDuration(min: number): string {
  if (min < 60) return `${faDigits(min)} دقیقه`;
  const hours = Math.floor(min / 60);
  const rest = min % 60;
  if (rest === 0) return `${faDigits(hours)} ساعت`;
  return `${faDigits(hours)} ساعت و ${faDigits(rest)} دقیقه`;
}

export function formatPhone(e164: string): string {
  return faDigits(e164.replace(/^\+98/, '0'));
}

export function formatCount(n: number): string {
  return new Intl.NumberFormat('fa-IR').format(n);
}

/** Signed percentage for period-over-period deltas, e.g. «+۱۲٪». */
export function formatDelta(percent: number): string {
  const rounded = Math.round(percent);
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return `${sign}${faDigits(Math.abs(rounded))}٪`;
}

/** mm:ss countdown, fa digits, clamped at 00:00. */
export function formatCountdown(msRemaining: number): string {
  const totalSeconds = Math.max(0, Math.ceil(msRemaining / 1000));
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return faDigits(`${minutes}:${seconds}`);
}
