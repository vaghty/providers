import type { NotificationTemplate, ProviderNotification } from '@/api/types';
import { formatToman } from '@/domain/money';

/**
 * Turning a notification row into a sentence.
 *
 * The server stores `template` plus a loose `payload` and renders the SMS
 * from `api/src/i18n/fa/sms.json`. This does NOT re-render that text, and the
 * difference matters: an SMS is a push into a stranger's inbox and has to
 * restate everything, while this list is read by a provider who is already
 * inside their own panel. «یادآوری: فردا ساعت ۱۴:۳۰ با علی نوبت دارید» is the
 * right sentence for a phone and the wrong one for a screen that has a
 * calendar on it.
 *
 * A TITLE and an optional DETAIL, therefore. The title says what happened and
 * is scannable down a column; the detail carries the one variable worth
 * repeating.
 *
 * 🔴 `providerName` HOLDS THE CLIENT'S NAME ON A PROVIDER'S ROW
 * ------------------------------------------------------------
 * `reservation_confirmed` and `reservation_cancelled` are written to BOTH
 * recipients — 15 of the 17 provider rows in the seeded database are one of
 * these two — and the payload is built once, for the client-facing sentence
 * in `sms.json`, then reused verbatim for the provider. So on a provider's
 * row, the field named `providerName` contains the CLIENT'S name (or their
 * phone number when they have none):
 *
 *     recipient=provider  {"providerName": "Navid", "counterpartPhone": "+9899…"}
 *
 * Read at face value it renders a client's name where a provider expects
 * their own salon, on the most common notification in the product. The field
 * means "the other party" and is named for whose sentence it was written for.
 * `counterparty()` below reads it as that, and this comment is the only place
 * that fact is written down.
 *
 * The first draft of this module assumed these two templates were
 * client-only, because the enum is shared and the endpoint is scoped by
 * recipient. Checking the actual table is what found otherwise; the type said
 * nothing either way.
 */
const TITLES: Record<NotificationTemplate, string> = {
  provider_reminder_24h: 'یادآوری نوبت فردا',
  provider_reminder_2h: 'یادآوری نوبت امروز',
  provider_approved: 'پروفایل شما تأیید شد',
  payout_sent: 'تسویه انجام شد',
  no_show_recorded: 'عدم حضور ثبت شد',
  settlement_requested: 'درخواست تسویه',
  reservation_confirmed: 'نوبت تازه ثبت شد',
  reservation_cancelled: 'نوبت لغو شد',
  reminder_24h: 'یادآوری نوبت فردا',
  reminder_2h: 'یادآوری نوبت امروز',
  payment_issue_apology: 'مشکل در پرداخت',
  otp_code: 'کد تأیید',
};

/**
 * The OTHER party on a shared-template notification.
 *
 * See the 🔴 note above: on a provider's row `providerName` is the client.
 * Falls back to the phone, which is always present and is a worse label but
 * never a wrong one — an unnamed walk-in client legitimately has no name.
 */
function counterparty(payload: Record<string, unknown>): string | null {
  return text(payload, 'providerName') ?? text(payload, 'counterpartPhone');
}

/** A payload value that is meant to be a string, or null if it is not one. */
function text(payload: Record<string, unknown>, key: string): string | null {
  const value = payload[key];
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

/**
 * A payload value that is meant to be an amount IN RIAL.
 *
 * `sms.json` renders these with the word ریال, so the payload is Rial and
 * `formatToman` does the one division. Accepts a number or a numeric string
 * — the payload is a JSON blob whose shape is documented with the copy and
 * not by a type, so a bigint that crossed the wire as a string is a real
 * possibility rather than defensive noise.
 */
function rial(payload: Record<string, unknown>, key: string): number | null {
  const value = payload[key];
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value);
  return null;
}

export interface NotificationCopy {
  title: string;
  detail: string | null;
}

export function describeNotification(
  notification: ProviderNotification,
): NotificationCopy {
  const { template, payload } = notification;
  const title = TITLES[template];

  switch (template) {
    case 'provider_reminder_24h':
    case 'provider_reminder_2h': {
      const time = text(payload, 'time');
      const client = text(payload, 'clientName');
      // Both parts are optional in the payload and either can be missing, so
      // the sentence is assembled from what is actually there rather than
      // interpolated blind — «ساعت undefined با undefined» is worse than a
      // title on its own.
      const parts = [
        time ? `ساعت ${time}` : null,
        client ? `با ${client}` : null,
      ].filter(Boolean);
      return { title, detail: parts.length ? parts.join(' ') : null };
    }

    case 'payout_sent': {
      const amount = rial(payload, 'amount');
      const from = text(payload, 'periodStart');
      const to = text(payload, 'periodEnd');
      const period = from && to ? `دورهٔ ${from} تا ${to}` : null;
      const money = amount === null ? null : formatToman(amount);
      return {
        title,
        detail: [money, period].filter(Boolean).join(' · ') || null,
      };
    }

    case 'settlement_requested': {
      const amount = rial(payload, 'amount');
      return {
        title,
        detail: amount === null ? null : `باقی‌ماندهٔ مشتری: ${formatToman(amount)}`,
      };
    }

    case 'no_show_recorded': {
      const time = text(payload, 'time');
      return { title, detail: time ? `نوبت ${time}` : null };
    }

    case 'provider_approved':
      // The URL is deliberately NOT shown. The provider is signed in and one
      // tap from their own profile; a link in a history row is a second path
      // to the same place and the only one that can go stale.
      return { title, detail: null };

    case 'reservation_confirmed':
    case 'reservation_cancelled': {
      // The two most common rows in a provider's list, and the two whose
      // payload field names describe the CLIENT's sentence. See the 🔴 note.
      const who = counterparty(payload);
      const time = text(payload, 'time');
      const parts = [
        time ? `نوبت ${time}` : null,
        who ? `با ${who}` : null,
      ].filter(Boolean);
      return { title, detail: parts.length ? parts.join(' ') : null };
    }

    // Genuinely client-only: never written with a provider recipient. Listed
    // rather than left to a `default` so the exhaustiveness check keeps
    // holding that claim as the enum grows — which is what surfaced the two
    // cases above being wrong about it.
    case 'otp_code':
    case 'reminder_24h':
    case 'reminder_2h':
    case 'payment_issue_apology':
      return { title, detail: null };
  }
}
