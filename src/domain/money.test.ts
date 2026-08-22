import { describe, expect, it } from 'vitest';
import {
  faDigits,
  formatCountdown,
  formatDelta,
  formatDuration,
  formatPhone,
  formatToman,
  formatTomanCompact,
  toLatinDigits,
  tomanToRial,
  tomanValue,
} from '@/domain/money';

// The Rial/Toman conversion is the first thing tested in any payment work in
// this project. A silent 10× is the worst bug this codebase can ship, and it
// is invisible in every screenshot.
describe('Rial ↔ Toman', () => {
  it('divides Rial by 10 to display Toman', () => {
    expect(formatToman(2_500_000)).toBe('۲۵۰٬۰۰۰ تومان');
  });

  it('floors rather than rounding, so a price never displays higher than charged', () => {
    expect(tomanValue(199)).toBe('۱۹');
  });

  it('handles zero', () => {
    expect(formatToman(0)).toBe('۰ تومان');
  });

  it('multiplies Toman back to Rial for the API', () => {
    expect(tomanToRial(250_000)).toBe(2_500_000);
  });

  it('round-trips without drift', () => {
    const rial = 2_500_000;
    // toLatinDigits first: \D matches Persian digits too, so stripping
    // separators without normalizing would leave an empty string.
    const digits = toLatinDigits(tomanValue(rial)).replace(/\D/g, '');
    expect(tomanToRial(Number(digits))).toBe(rial);
  });

  it('formats the 50,000 Toman platform fee as it appears on a booking', () => {
    expect(formatToman(500_000)).toBe('۵۰٬۰۰۰ تومان');
  });
});

describe('formatTomanCompact', () => {
  it('abbreviates millions', () => {
    expect(formatTomanCompact(12_000_000)).toBe('۱٫۲ م');
  });

  it('drops a trailing .0', () => {
    expect(formatTomanCompact(20_000_000)).toBe('۲ م');
  });

  it('abbreviates thousands', () => {
    expect(formatTomanCompact(2_500_000)).toBe('۲۵۰ هـ');
  });

  it('leaves small values alone', () => {
    expect(formatTomanCompact(5_000)).toBe('۵۰۰');
  });
});

describe('digits', () => {
  it('converts latin to persian', () => {
    expect(faDigits('1405-04-25')).toBe('۱۴۰۵-۰۴-۲۵');
  });

  it('normalizes persian digits back to latin', () => {
    expect(toLatinDigits('۰۹۱۲۳۴۵۶۷۸۹')).toBe('09123456789');
  });

  it('normalizes arabic-indic digits back to latin', () => {
    expect(toLatinDigits('٠٩١٢')).toBe('0912');
  });

  it('leaves non-digits untouched', () => {
    expect(toLatinDigits('+۹۸۹۱۲')).toBe('+98912');
  });
});

describe('formatDuration', () => {
  it('renders sub-hour durations in minutes', () => {
    expect(formatDuration(45)).toBe('۴۵ دقیقه');
  });

  it('renders whole hours without a minutes clause', () => {
    expect(formatDuration(120)).toBe('۲ ساعت');
  });

  it('renders mixed durations', () => {
    expect(formatDuration(90)).toBe('۱ ساعت و ۳۰ دقیقه');
  });
});

describe('formatPhone', () => {
  it('renders E.164 as a local persian-digit number', () => {
    expect(formatPhone('+989123456789')).toBe('۰۹۱۲۳۴۵۶۷۸۹');
  });
});

describe('formatDelta', () => {
  it('signs a positive delta', () => {
    expect(formatDelta(12.4)).toBe('+۱۲٪');
  });

  it('uses a real minus sign, not a hyphen', () => {
    expect(formatDelta(-8)).toBe('−۸٪');
  });

  it('leaves zero unsigned', () => {
    expect(formatDelta(0)).toBe('۰٪');
  });
});

describe('formatCountdown', () => {
  it('pads to mm:ss', () => {
    expect(formatCountdown(65_000)).toBe('۰۱:۰۵');
  });

  it('clamps below zero', () => {
    expect(formatCountdown(-5_000)).toBe('۰۰:۰۰');
  });
});
