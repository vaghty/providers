import { describe, expect, it } from 'vitest';
import {
  addDays,
  apiTimeToMinutes,
  diffDays,
  jalaliDayLabel,
  jalaliDayNumber,
  minutesToApiTime,
  minutesToTimeLabel,
  relativeDayLabel,
  startOfJalaliMonth,
  startOfWeek,
  tehranWeekday,
  tehranDateOf,
  tehranMinutesOfDay,
  tehranTimeLabel,
  todayInTehran,
} from '@/domain/time';

describe('tehranDateOf', () => {
  it('returns a Gregorian YYYY-MM-DD, not a Jalali one — API params are Gregorian', () => {
    expect(tehranDateOf(new Date('2026-07-18T09:00:00Z'))).toBe('2026-07-18');
  });

  it('rolls to the next day for instants after 20:30 UTC (Tehran is +03:30)', () => {
    expect(tehranDateOf(new Date('2026-07-18T21:00:00Z'))).toBe('2026-07-19');
  });

  it('does not roll at 20:29 UTC', () => {
    expect(tehranDateOf(new Date('2026-07-18T20:29:00Z'))).toBe('2026-07-18');
  });
});

describe('addDays / diffDays', () => {
  it('adds across a month boundary', () => {
    expect(addDays('2026-07-31', 1)).toBe('2026-08-01');
  });

  it('subtracts across a year boundary', () => {
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('is its own inverse', () => {
    expect(addDays(addDays('2026-03-15', 40), -40)).toBe('2026-03-15');
  });

  it('measures a positive span', () => {
    expect(diffDays('2026-07-01', '2026-07-18')).toBe(17);
  });

  it('measures a negative span', () => {
    expect(diffDays('2026-07-18', '2026-07-01')).toBe(-17);
  });
});

describe('tehranWeekday', () => {
  // Regression: deriving the weekday with getUTCDay() on the Tehran day-start
  // instant reports the *previous* day, because that instant is 20:30 UTC on
  // the day before. It shifted every week-calendar column by one.
  it('reports Saturday for a Saturday', () => {
    expect(tehranWeekday('2026-07-18')).toBe(6);
  });

  it('reports Friday for a Friday', () => {
    expect(tehranWeekday('2026-07-17')).toBe(5);
  });

  it('reports Sunday for a Sunday', () => {
    expect(tehranWeekday('2026-07-19')).toBe(0);
  });

  it('disagrees with getUTCDay(), which is the whole point', () => {
    expect(tehranWeekday('2026-07-18')).not.toBe(
      new Date('2026-07-18T00:00:00+03:30').getUTCDay(),
    );
  });
});

describe('startOfWeek', () => {
  // The Iranian week runs Saturday → Friday.
  it('returns the same day when it is already Saturday', () => {
    expect(startOfWeek('2026-07-18')).toBe('2026-07-18');
  });

  it('walks back to Saturday from mid-week', () => {
    // 2026-07-22 is a Wednesday.
    expect(startOfWeek('2026-07-22')).toBe('2026-07-18');
  });

  it('walks back from Friday, the last day of the week', () => {
    // 2026-07-24 is a Friday — the last day before the next Saturday.
    expect(startOfWeek('2026-07-24')).toBe('2026-07-18');
  });

  it('is idempotent', () => {
    expect(startOfWeek(startOfWeek('2026-07-22'))).toBe('2026-07-18');
  });
});

describe('jalali', () => {
  it('finds the first day of the Jalali month', () => {
    expect(jalaliDayNumber(startOfJalaliMonth('2026-07-18'))).toBe(1);
  });

  it('is idempotent', () => {
    const first = startOfJalaliMonth('2026-07-18');
    expect(startOfJalaliMonth(first)).toBe(first);
  });

  it('labels today', () => {
    const now = new Date('2026-07-18T09:00:00Z');
    expect(jalaliDayLabel('2026-07-18', now).startsWith('امروز')).toBe(true);
  });

  it('labels tomorrow', () => {
    const now = new Date('2026-07-18T09:00:00Z');
    expect(jalaliDayLabel('2026-07-19', now).startsWith('فردا')).toBe(true);
  });

  it('labels yesterday', () => {
    const now = new Date('2026-07-18T09:00:00Z');
    expect(jalaliDayLabel('2026-07-17', now).startsWith('دیروز')).toBe(true);
  });

  it('falls back to a weekday name further out', () => {
    const now = new Date('2026-07-18T09:00:00Z');
    const label = jalaliDayLabel('2026-07-25', now);
    expect(label).toContain('·');
    expect(label.startsWith('امروز')).toBe(false);
  });
});

describe('minutes-of-day', () => {
  it('converts an instant to Tehran minutes past midnight', () => {
    // 09:00 UTC is 12:30 Tehran.
    expect(tehranMinutesOfDay(new Date('2026-07-18T09:00:00Z'))).toBe(750);
  });

  it('renders a persian-digit clock label', () => {
    expect(minutesToTimeLabel(540)).toBe('۰۹:۰۰');
  });

  it('renders a latin API time', () => {
    expect(minutesToApiTime(540)).toBe('09:00');
  });

  it('round-trips API times', () => {
    expect(apiTimeToMinutes(minutesToApiTime(1_005))).toBe(1_005);
  });

  it('parses an API time', () => {
    expect(apiTimeToMinutes('18:45')).toBe(1_125);
  });
});

describe('tehranTimeLabel', () => {
  it('renders 24-hour Tehran local time in persian digits', () => {
    expect(tehranTimeLabel(new Date('2026-07-18T09:00:00Z'))).toBe('۱۲:۳۰');
  });
});

describe('relativeDayLabel', () => {
  const now = new Date('2026-07-18T09:00:00Z');

  it('says today', () => {
    expect(relativeDayLabel('2026-07-18', now)).toBe('امروز');
  });

  it('says yesterday', () => {
    expect(relativeDayLabel('2026-07-17', now)).toBe('دیروز');
  });

  it('counts days under a month', () => {
    expect(relativeDayLabel('2026-07-08', now)).toBe('۱۰ روز پیش');
  });

  it('switches to months', () => {
    expect(relativeDayLabel('2026-05-18', now)).toBe('۲ ماه پیش');
  });

  it('switches to years', () => {
    expect(relativeDayLabel('2025-01-18', now)).toBe('۱ سال پیش');
  });
});

describe('todayInTehran', () => {
  it('agrees with tehranDateOf', () => {
    const now = new Date('2026-07-18T09:00:00Z');
    expect(todayInTehran(now)).toBe(tehranDateOf(now));
  });
});
