import { describe, expect, it } from 'vitest';
import {
  chunk,
  formatIranMobile,
  MAX_ROSTER_BATCH,
  normalizeIranMobile,
  parsePhoneList,
} from '@/domain/phone';

describe('normalizeIranMobile', () => {
  // Every shape the server's own normalizeIranPhone() accepts. This list is
  // the contract between the two implementations: if the server widens what
  // it takes, this test is where the divergence has to be noticed.
  it.each([
    ['09121234567', '+989121234567'],
    ['9121234567', '+989121234567'],
    ['989121234567', '+989121234567'],
    ['+989121234567', '+989121234567'],
    ['00989121234567', '+989121234567'],
    ['0912 123 4567', '+989121234567'],
    ['0912-123-4567', '+989121234567'],
    ['(0912) 123.4567', '+989121234567'],
    ['۰۹۱۲۱۲۳۴۵۶۷', '+989121234567'],
    ['٠٩١٢١٢٣٤٥٦٧', '+989121234567'],
  ])('accepts %s', (input, expected) => {
    expect(normalizeIranMobile(input)).toBe(expected);
  });

  it.each([
    ['', 'empty'],
    ['0812345678', 'a landline, not a mobile'],
    ['0912123456', 'one digit short'],
    ['091212345678', 'one digit long'],
    ['+447700900000', 'not Iranian'],
    ['not a number', 'text'],
  ])('rejects %s (%s)', (input) => {
    expect(normalizeIranMobile(input)).toBeNull();
  });
});

describe('formatIranMobile', () => {
  it('renders the local grouped form in Persian digits', () => {
    expect(formatIranMobile('+989121234567')).toBe('۰۹۱۲ ۱۲۳ ۴۵۶۷');
  });

  // A number the server accepted through a path this app does not model must
  // be shown as stored, never silently reshaped into something that is not
  // the value on the roster.
  it('passes through anything that is not an Iranian mobile', () => {
    expect(formatIranMobile('+447700900000')).toBe('+447700900000');
  });
});

describe('parsePhoneList', () => {
  it('splits on newlines, commas and semicolons', () => {
    const result = parsePhoneList('09121234567\n09121234568,09121234569;09121234570');
    expect(result.valid).toHaveLength(4);
    expect(result.invalid).toEqual([]);
    expect(result.duplicates).toBe(0);
  });

  it('counts duplicates instead of silently collapsing them', () => {
    // The same number in three different notations is one number.
    const result = parsePhoneList('09121234567\n+989121234567\n۰۹۱۲۱۲۳۴۵۶۷');
    expect(result.valid).toEqual(['+989121234567']);
    expect(result.duplicates).toBe(2);
  });

  it('keeps the original text of an unreadable line so it can be shown back', () => {
    const result = parsePhoneList('09121234567\nمریم\n0812345678');
    expect(result.valid).toEqual(['+989121234567']);
    expect(result.invalid).toEqual(['مریم', '0812345678']);
  });

  it('ignores blank lines and surrounding whitespace', () => {
    const result = parsePhoneList('\n  09121234567  \n\n\n');
    expect(result.valid).toEqual(['+989121234567']);
    expect(result.invalid).toEqual([]);
  });

  it('preserves first-seen order', () => {
    const result = parsePhoneList('09121234569\n09121234567\n09121234568');
    expect(result.valid).toEqual([
      '+989121234569',
      '+989121234567',
      '+989121234568',
    ]);
  });
});

describe('chunk', () => {
  it('batches at the server limit', () => {
    const items = Array.from({ length: 1001 }, (_, i) => i);
    const batches = chunk(items, MAX_ROSTER_BATCH);
    expect(batches.map((b) => b.length)).toEqual([500, 500, 1]);
  });

  it('returns nothing for an empty input rather than one empty batch', () => {
    expect(chunk([], MAX_ROSTER_BATCH)).toEqual([]);
  });
});
