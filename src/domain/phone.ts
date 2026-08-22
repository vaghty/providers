import { toLatinDigits } from '@/domain/money';

/**
 * Iranian mobile numbers, for the known-client roster.
 *
 * ── WHY THIS IS A SECOND IMPLEMENTATION, AND WHY THAT IS ACCEPTABLE HERE ──
 *
 * `api/src/common/utils/phone.util.ts` normalizes every phone entering the
 * system, and it is authoritative: `AttributionService` re-normalizes every
 * entry this app sends. So nothing here can make the server accept a number
 * it would otherwise reject.
 *
 * What it CAN do is reject locally something the server would have accepted —
 * a pasted list of 200 contacts silently losing four of them. That is the
 * only failure mode, and it is why this mirrors the server's peeling rules
 * exactly rather than approximating them with one loose regex, and why
 * `phone.test.ts` runs the server's own accepted-input list.
 *
 * It exists at all because a bulk paste has to be deduplicated and counted
 * BEFORE it is sent — "۴۰ شماره، ۳ تای جدید" cannot be computed from a
 * response that has already collapsed duplicates.
 */

/** E.164 (`+989121234567`), or null when the input is not a plausible
 *  Iranian mobile. Null rather than a throw: this runs per line over pasted
 *  text, where an unparseable line is expected input, not an exception. */
export function normalizeIranMobile(raw: string): string | null {
  const digitsOnly = toLatinDigits(raw)
    .replace(/[\s\-().]/g, '')
    .replace(/^\+/, '00');

  let national: string | null = null;
  if (/^00989\d{9}$/.test(digitsOnly)) national = digitsOnly.slice(4);
  else if (/^989\d{9}$/.test(digitsOnly)) national = digitsOnly.slice(2);
  else if (/^09\d{9}$/.test(digitsOnly)) national = digitsOnly.slice(1);
  else if (/^9\d{9}$/.test(digitsOnly)) national = digitsOnly;

  if (national === null) return null;
  return `+98${national}`;
}

/**
 * E.164 → the local grouped form a Persian speaker reads: ۰۹۱۲ ۱۲۳ ۴۵۶۷.
 *
 * Persian digits and a space every few places, because an eleven-digit run of
 * Latin numerals is the shape in which a transposed pair is invisible — and
 * the whole point of the roster screen is that the provider can check their
 * own list by eye.
 */
export function formatIranMobile(e164: string): string {
  const match = /^\+98(9\d{9})$/.exec(e164);
  // Not ours to reformat — show it exactly as stored rather than mangling a
  // number the server accepted through some path this function does not know.
  if (!match) return e164;
  const national = match[1] as string;
  const local = `0${national}`;
  return toPersianDigits(
    `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`,
  );
}

const PERSIAN_ZERO = 0x06f0;

function toPersianDigits(value: string): string {
  return value.replace(/[0-9]/g, (d) =>
    String.fromCharCode(PERSIAN_ZERO + Number(d)),
  );
}

export interface ParsedPhoneList {
  /** Normalized, de-duplicated, in first-seen order. */
  valid: string[];
  /** The original text of each line that could not be read as a mobile. */
  invalid: string[];
  /** How many lines were dropped as repeats of a number already in `valid`. */
  duplicates: number;
}

/**
 * Reads a pasted block — one number per line, or comma/semicolon separated,
 * which is what a contacts export and a copied WhatsApp list actually look
 * like.
 *
 * Duplicates are counted rather than silently collapsed. A provider who
 * pastes 200 lines and is told "۱۹۶ شماره" without explanation assumes the
 * screen lost four of them; told "۴ تکراری" they know it did not.
 */
export function parsePhoneList(text: string): ParsedPhoneList {
  const seen = new Set<string>();
  const valid: string[] = [];
  const invalid: string[] = [];
  let duplicates = 0;

  for (const raw of text.split(/[\n,;]+/)) {
    const trimmed = raw.trim();
    if (trimmed === '') continue;
    const normalized = normalizeIranMobile(trimmed);
    if (normalized === null) {
      invalid.push(trimmed);
      continue;
    }
    if (seen.has(normalized)) {
      duplicates += 1;
      continue;
    }
    seen.add(normalized);
    valid.push(normalized);
  }

  return { valid, invalid, duplicates };
}

/** The server refuses more than 500 entries in one request, so the UI batches
 *  at the same number rather than discovering the limit as a 400. */
export const MAX_ROSTER_BATCH = 500;

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}
