/**
 * Renders a Toman amount in Persian words.
 *
 * Entering money as digits is where an extra zero hides — «۲۵۰۰۰۰۰» and
 * «۲۵۰۰۰۰» look nearly identical at a glance, and the difference is a 10×
 * mispriced service. Spelling the amount out gives the provider a second,
 * structurally different reading of the same number, so the mistake becomes
 * obvious before it is saved.
 */

const ONES = [
  '',
  'یک',
  'دو',
  'سه',
  'چهار',
  'پنج',
  'شش',
  'هفت',
  'هشت',
  'نه',
];

const TEENS = [
  'ده',
  'یازده',
  'دوازده',
  'سیزده',
  'چهارده',
  'پانزده',
  'شانزده',
  'هفده',
  'هجده',
  'نوزده',
];

const TENS = [
  '',
  '',
  'بیست',
  'سی',
  'چهل',
  'پنجاه',
  'شصت',
  'هفتاد',
  'هشتاد',
  'نود',
];

const HUNDREDS = [
  '',
  'صد',
  'دویست',
  'سیصد',
  'چهارصد',
  'پانصد',
  'ششصد',
  'هفتصد',
  'هشتصد',
  'نهصد',
];

/** Persian groups by thousands, same as English. */
const SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'هزار میلیارد'];

/** 0–999 in words. Returns '' for 0 so empty groups can be dropped. */
function threeDigitsToWords(value: number): string {
  const parts: string[] = [];

  const hundreds = Math.floor(value / 100);
  const rest = value % 100;

  if (hundreds > 0) parts.push(HUNDREDS[hundreds] ?? '');

  if (rest >= 10 && rest < 20) {
    parts.push(TEENS[rest - 10] ?? '');
  } else {
    const tens = Math.floor(rest / 10);
    const ones = rest % 10;
    if (tens > 0) parts.push(TENS[tens] ?? '');
    if (ones > 0) parts.push(ONES[ones] ?? '');
  }

  return parts.filter(Boolean).join(' و ');
}

/** The integer in Persian words. `0` renders as «صفر». */
export function numberToPersianWords(value: number): string {
  if (!Number.isFinite(value)) return '';
  const rounded = Math.floor(Math.abs(value));
  if (rounded === 0) return 'صفر';

  const groups: number[] = [];
  let remaining = rounded;
  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }

  if (groups.length > SCALES.length) return '';

  const parts: string[] = [];
  // Most-significant group first.
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    const group = groups[index] ?? 0;
    if (group === 0) continue;
    const words = threeDigitsToWords(group);
    const scale = SCALES[index] ?? '';
    parts.push(scale ? `${words} ${scale}` : words);
  }

  const sign = value < 0 ? 'منفی ' : '';
  return `${sign}${parts.join(' و ')}`;
}

/**
 * A Rial amount spelled out in Toman, for confirming a price by reading.
 * Free is stated outright rather than as «صفر تومان», which reads like a
 * missing value instead of a deliberate choice.
 */
export function tomanInWords(rial: number): string {
  const toman = Math.floor(rial / 10);
  if (toman === 0) return 'رایگان';
  return `${numberToPersianWords(toman)} تومان`;
}
