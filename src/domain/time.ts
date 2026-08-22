import { faDigits } from '@/domain/money';

/**
 * Every timezone conversion in this app happens in this file.
 * Iran is a fixed UTC+03:30 with no DST, which is what makes the string
 * arithmetic below exact rather than approximate.
 */
const TEHRAN_TZ = 'Asia/Tehran';

/** Gregorian YYYY-MM-DD in Tehran. `en-CA` is the trick — it formats as
 *  ISO date parts in an arbitrary timezone. API `date` params are always
 *  Gregorian even though the UI renders Jalali. */
export function tehranDateOf(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TEHRAN_TZ }).format(d);
}

export function todayInTehran(now: Date = new Date()): string {
  return tehranDateOf(now);
}

export function tehranDayStart(date: string): Date {
  return new Date(`${date}T00:00:00+03:30`);
}

export function tehranDayEnd(date: string): Date {
  return new Date(`${date}T23:59:59.999+03:30`);
}

export function addDays(date: string, n: number): string {
  const instant = tehranDayStart(date);
  instant.setUTCDate(instant.getUTCDate() + n);
  return tehranDateOf(instant);
}

export function diffDays(from: string, to: string): number {
  const ms = tehranDayStart(to).getTime() - tehranDayStart(from).getTime();
  return Math.round(ms / 86_400_000);
}

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

/** 0=Sunday … 6=Saturday, as observed in Tehran.
 *
 *  Deliberately not `getUTCDay()`: a Tehran day starts at 20:30 UTC the day
 *  before, so `getUTCDay()` on that instant reports the *previous* weekday and
 *  silently shifts every column of the week calendar by one. */
export function tehranWeekday(date: string): number {
  const label = new Intl.DateTimeFormat('en-US', {
    timeZone: TEHRAN_TZ,
    weekday: 'short',
  }).format(tehranDayStart(date));
  return WEEKDAY_INDEX[label] ?? 0;
}

/** Saturday-first, matching the Iranian week. Returns the YYYY-MM-DD of the
 *  Saturday on or before `date`. */
export function startOfWeek(date: string): string {
  const sinceSaturday = (tehranWeekday(date) + 1) % 7;
  return addDays(date, -sinceSaturday);
}

/**
 * The YYYY-MM-DD of the LAST day of `date`'s Jalali month.
 *
 * Walked forward rather than computed, for the same reason
 * `startOfJalaliMonth` walks backward: Jalali months are 29, 30 or 31 days
 * depending on the month and the year, and `Intl` is the only source of truth
 * this app allows itself. Bounded at 32 steps so a malformed input cannot
 * spin — a month is never longer than that, so hitting the bound is a bug,
 * not a long month.
 */
export function endOfJalaliMonth(date: string): string {
  let cursor = startOfJalaliMonth(date);
  for (let i = 0; i < 32; i += 1) {
    const next = addDays(cursor, 1);
    if (jalaliDayNumber(next) === 1) return cursor;
    cursor = next;
  }
  return cursor;
}

/** Jalali month boundaries. Derived by walking, not by arithmetic — the
 *  Jalali month length varies and `Intl` is the only source of truth we
 *  allow ourselves (no date library). */
export function startOfJalaliMonth(date: string): string {
  let cursor = date;
  while (jalaliDayNumber(cursor) !== 1) {
    cursor = addDays(cursor, -1);
  }
  return cursor;
}

function jalaliParts(date: string): Intl.DateTimeFormatPart[] {
  return new Intl.DateTimeFormat('en-u-ca-persian', {
    timeZone: TEHRAN_TZ,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(tehranDayStart(date));
}

function jalaliPart(date: string, type: 'year' | 'month' | 'day'): number {
  const part = jalaliParts(date).find((p) => p.type === type);
  return part ? Number(part.value) : 1;
}

export function jalaliDayNumber(date: string): number {
  return jalaliPart(date, 'day');
}

/** «۲۵ تیر» */
export function jalaliDayMonth(date: string): string {
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    timeZone: TEHRAN_TZ,
    day: 'numeric',
    month: 'long',
  }).format(tehranDayStart(date));
}

/** «۲۵ تیر ۱۴۰۵» */
export function jalaliFullDate(date: string): string {
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    timeZone: TEHRAN_TZ,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(tehranDayStart(date));
}

/** «تیر ۱۴۰۵» — month view header. */
export function jalaliMonthYear(date: string): string {
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    timeZone: TEHRAN_TZ,
    month: 'long',
    year: 'numeric',
  }).format(tehranDayStart(date));
}

export function jalaliWeekday(date: string): string {
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    timeZone: TEHRAN_TZ,
    weekday: 'long',
  }).format(tehranDayStart(date));
}

/** «امروز · ۲۵ تیر» / «فردا · ۲۶ تیر» / «شنبه · ۳ مرداد» */
export function jalaliDayLabel(date: string, now: Date = new Date()): string {
  const today = tehranDateOf(now);
  const dayMonth = jalaliDayMonth(date);
  if (date === today) return `امروز · ${dayMonth}`;
  if (date === addDays(today, 1)) return `فردا · ${dayMonth}`;
  if (date === addDays(today, -1)) return `دیروز · ${dayMonth}`;
  return `${jalaliWeekday(date)} · ${dayMonth}`;
}

/** «۱۴:۳۰» */
export function tehranTimeLabel(d: Date): string {
  return new Intl.DateTimeFormat('fa-IR', {
    timeZone: TEHRAN_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(d);
}

/** Minutes elapsed since Tehran midnight — the vertical axis of the day
 *  calendar. Computed from formatted parts rather than UTC offsets so the
 *  fixed +03:30 never has to be reasoned about at the call site. */
export function tehranMinutesOfDay(d: Date): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TEHRAN_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  return hour * 60 + minute;
}

/** «۰۹:۰۰» from a minutes-of-day integer — working-hours editor and rulers. */
export function minutesToTimeLabel(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return faDigits(
    `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  );
}

/** "HH:mm" (latin, API shape) from minutes-of-day. */
export function minutesToApiTime(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** Inverse of the above: "09:30" → 570. */
export function apiTimeToMinutes(time: string): number {
  const [hour = '0', minute = '0'] = time.split(':');
  return Number(hour) * 60 + Number(minute);
}

/** «۲۵ تیر، ۱۴:۳۰» — one-line stamp for lists and detail headers. */
export function tehranDateTimeLabel(iso: string): string {
  const d = new Date(iso);
  return `${jalaliDayMonth(tehranDateOf(d))}، ${tehranTimeLabel(d)}`;
}

/** «۳ روز پیش» / «۲ ساعت پیش» — CRM last-visit column. */
export function relativeDayLabel(date: string, now: Date = new Date()): string {
  const days = diffDays(date, tehranDateOf(now));
  if (days === 0) return 'امروز';
  if (days === 1) return 'دیروز';
  if (days < 30) return `${faDigits(days)} روز پیش`;
  if (days < 365) return `${faDigits(Math.floor(days / 30))} ماه پیش`;
  return `${faDigits(Math.floor(days / 365))} سال پیش`;
}
