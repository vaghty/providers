import { describe, expect, it } from 'vitest';
import { formatTomanInput, parseTomanInput } from '@/components/MoneyInput';

// MoneyInput is the only ×10 site in the app, as formatToman is the only ÷10.
// If these two drift apart, every price in the product is wrong by an order of
// magnitude and nothing on screen looks broken.
describe('parseTomanInput', () => {
  it('converts a plain Toman entry to Rial', () => {
    expect(parseTomanInput('250000')).toBe(2_500_000);
  });

  it('accepts Persian digits, which is what a fa-IR keyboard produces', () => {
    expect(parseTomanInput('۲۵۰۰۰۰')).toBe(2_500_000);
  });

  it('ignores grouping separators the field itself renders', () => {
    expect(parseTomanInput('۲۵۰,۰۰۰')).toBe(2_500_000);
  });

  it('ignores stray non-digits rather than producing NaN', () => {
    expect(parseTomanInput('250000 تومان')).toBe(2_500_000);
  });

  it('returns null for an empty field instead of 0 — an empty price is not free', () => {
    expect(parseTomanInput('')).toBeNull();
  });

  it('returns null when nothing numeric was typed', () => {
    expect(parseTomanInput('abc')).toBeNull();
  });

  it('treats an explicit zero as zero, not as empty', () => {
    expect(parseTomanInput('0')).toBe(0);
  });
});

describe('formatTomanInput', () => {
  it('renders Rial as grouped Persian-digit Toman', () => {
    expect(formatTomanInput(2_500_000)).toBe('۲۵۰,۰۰۰');
  });

  it('renders null as an empty field', () => {
    expect(formatTomanInput(null)).toBe('');
  });

  it('renders zero', () => {
    expect(formatTomanInput(0)).toBe('۰');
  });
});

describe('round trip', () => {
  it('survives display → parse without drift', () => {
    for (const rial of [0, 10, 500_000, 2_500_000, 99_999_990]) {
      expect(parseTomanInput(formatTomanInput(rial))).toBe(rial);
    }
  });

  it('pins the platform fee: 50,000 Toman is 500,000 Rial', () => {
    expect(parseTomanInput('50000')).toBe(500_000);
  });
});
