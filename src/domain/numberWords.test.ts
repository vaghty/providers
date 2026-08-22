import { describe, expect, it } from 'vitest';
import { numberToPersianWords, tomanInWords } from '@/domain/numberWords';

describe('numberToPersianWords', () => {
  it('renders zero', () => {
    expect(numberToPersianWords(0)).toBe('صفر');
  });

  it('renders single digits', () => {
    expect(numberToPersianWords(7)).toBe('هفت');
  });

  it('renders the irregular teens', () => {
    expect(numberToPersianWords(15)).toBe('پانزده');
    expect(numberToPersianWords(11)).toBe('یازده');
  });

  it('renders a round ten without a trailing conjunction', () => {
    expect(numberToPersianWords(40)).toBe('چهل');
  });

  it('joins tens and ones with «و»', () => {
    expect(numberToPersianWords(45)).toBe('چهل و پنج');
  });

  it('renders hundreds', () => {
    expect(numberToPersianWords(300)).toBe('سیصد');
    expect(numberToPersianWords(500)).toBe('پانصد');
  });

  it('joins hundreds, tens and ones', () => {
    expect(numberToPersianWords(345)).toBe('سیصد و چهل و پنج');
  });

  it('renders thousands', () => {
    expect(numberToPersianWords(1_000)).toBe('یک هزار');
    expect(numberToPersianWords(250_000)).toBe('دویست و پنجاه هزار');
  });

  it('skips an empty middle group rather than emitting a stray conjunction', () => {
    // 1,000,005 has a zero thousands group.
    expect(numberToPersianWords(1_000_005)).toBe('یک میلیون و پنج');
  });

  it('renders millions', () => {
    expect(numberToPersianWords(2_500_000)).toBe(
      'دو میلیون و پانصد هزار',
    );
  });

  it('renders billions', () => {
    expect(numberToPersianWords(1_000_000_000)).toBe('یک میلیارد');
  });

  it('marks a negative amount', () => {
    expect(numberToPersianWords(-5)).toBe('منفی پنج');
  });

  it('floors a fractional input rather than producing nonsense', () => {
    expect(numberToPersianWords(45.9)).toBe('چهل و پنج');
  });

  it('returns empty for a non-finite input', () => {
    expect(numberToPersianWords(Number.NaN)).toBe('');
    expect(numberToPersianWords(Number.POSITIVE_INFINITY)).toBe('');
  });
});

describe('tomanInWords', () => {
  it('converts Rial to Toman before spelling it out', () => {
    // 2,500,000 Rial is 250,000 Toman — not two and a half million.
    expect(tomanInWords(2_500_000)).toBe('دویست و پنجاه هزار تومان');
  });

  it('states free outright, which reads as a choice rather than a missing value', () => {
    expect(tomanInWords(0)).toBe('رایگان');
  });

  it('spells the platform fee', () => {
    expect(tomanInWords(500_000)).toBe('پنجاه هزار تومان');
  });

  it('distinguishes amounts that look alike as digits', () => {
    // The whole reason this function exists: one extra zero.
    expect(tomanInWords(2_500_000)).not.toBe(tomanInWords(25_000_000));
  });
});
