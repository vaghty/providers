import { describe, expect, it } from 'vitest';
import { describeNotification } from '@/features/notifications/copy';
import type { ProviderNotification } from '@/api/types';

function make(
  template: ProviderNotification['template'],
  payload: Record<string, unknown> = {},
): ProviderNotification {
  return {
    id: 'n1',
    template,
    payload,
    channel: 'sms',
    status: 'sent',
    sentAt: '2026-08-23T10:00:00.000Z',
    readAt: null,
    createdAt: '2026-08-23T10:00:00.000Z',
  };
}

describe('describeNotification', () => {
  it('every template produces a non-empty title', () => {
    // The failure mode this pins is a blank row: a template with no title is
    // a notification that says nothing happened.
    const templates: ProviderNotification['template'][] = [
      'otp_code',
      'reservation_confirmed',
      'reservation_cancelled',
      'reminder_24h',
      'reminder_2h',
      'provider_reminder_24h',
      'provider_reminder_2h',
      'payout_sent',
      'provider_approved',
      'no_show_recorded',
      'payment_issue_apology',
      'settlement_requested',
    ];
    for (const template of templates) {
      expect(describeNotification(make(template)).title.length).toBeGreaterThan(0);
    }
  });

  it('a payout is read back in TOMAN, from a Rial payload', () => {
    // sms.json renders this figure with the word ریال, so the payload is
    // Rial. Showing it unconverted would be a 10× error on the one number a
    // provider checks against their bank.
    const { detail } = describeNotification(
      make('payout_sent', {
        amount: 12_000_000,
        periodStart: '1405-05-01',
        periodEnd: '1405-05-15',
      }),
    );
    expect(detail).toContain('۱٬۲۰۰٬۰۰۰');
    expect(detail).toContain('تومان');
  });

  it('accepts a numeric string amount — a bigint crosses the wire as one', () => {
    expect(
      describeNotification(make('settlement_requested', { amount: '5000000' }))
        .detail,
    ).toContain('۵۰۰٬۰۰۰');
  });

  it('a missing amount produces no detail rather than «NaN تومان»', () => {
    expect(describeNotification(make('payout_sent')).detail).toBeNull();
    expect(describeNotification(make('settlement_requested')).detail).toBeNull();
  });

  it('a reminder with both parts reads as one sentence', () => {
    expect(
      describeNotification(
        make('provider_reminder_2h', { time: '۱۴:۳۰', clientName: 'علی' }),
      ).detail,
    ).toBe('ساعت ۱۴:۳۰ با علی');
  });

  it('a reminder missing the client name drops that clause, not the whole detail', () => {
    expect(
      describeNotification(make('provider_reminder_24h', { time: '۰۹:۰۰' }))
        .detail,
    ).toBe('ساعت ۰۹:۰۰');
  });

  it('a reminder with nothing usable produces no detail', () => {
    // «ساعت undefined با undefined» is the alternative, and it has shipped in
    // other products.
    expect(describeNotification(make('provider_reminder_24h')).detail).toBeNull();
  });

  it('an empty-string payload value counts as missing', () => {
    expect(
      describeNotification(make('no_show_recorded', { time: '   ' })).detail,
    ).toBeNull();
  });

  it('🔴 a provider row reads `providerName` as the CLIENT', () => {
    // The trap: reservation_confirmed goes to BOTH parties with one payload,
    // built for the client's sentence. On a provider's row the field named
    // `providerName` holds the client. Rendering it as the provider shows a
    // salon owner a customer's name where their own business should be, on
    // the single most common notification in the product.
    expect(
      describeNotification(
        make('reservation_confirmed', {
          time: '2026/08/22 10:00',
          providerName: 'Navid',
          counterpartPhone: '+989981078085',
        }),
      ).detail,
    ).toBe('نوبت 2026/08/22 10:00 با Navid');
  });

  it('falls back to the phone when the counterparty has no name', () => {
    // A walk-in client legitimately has none, and the server writes the
    // phone into both fields in that case.
    expect(
      describeNotification(
        make('reservation_cancelled', {
          time: '2026/08/22 09:00',
          counterpartPhone: '+989121110001',
        }),
      ).detail,
    ).toBe('نوبت 2026/08/22 09:00 با +989121110001');
  });

  it('the approval URL is not surfaced', () => {
    expect(
      describeNotification(
        make('provider_approved', { profileUrl: 'https://vaghty.com/sara' }),
      ).detail,
    ).toBeNull();
  });
});
