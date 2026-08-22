import { request } from '@/api/http';
import { ApiError } from '@/api/errors';
import type {
  EarningsResponse,
  Paginated,
  PayoutAccountResponse,
  PayoutResponse,
  RegisterPayoutAccountDto,
  SettlementRequestResponse,
  WalletBalanceResponse,
  WalletEntryResponse,
} from '@/api/types';

/**
 * The provider money surface.
 *
 * Every one of these endpoints existed on the backend with no caller in this
 * app — the wallet, the payout history, the payout account, the settlement
 * request flow. The dashboard's «درآمد» route was a placeholder reading «این
 * صفحه در فاز ۹ ساخته می‌شود» while the API was already able to answer every
 * question it was standing in for.
 */

/**
 * The four-number money position: pending, available, paid out, lifetime.
 *
 * The one call this screen cannot do without — the others enrich it. Sourced
 * server-side from the ledger, not from a reservation aggregation; see the
 * endpoint's own note for why that distinction has teeth.
 */
export function getEarnings(signal?: AbortSignal): Promise<EarningsResponse> {
  return request<EarningsResponse>('/providers/me/earnings', {
    auth: true,
    signal,
  });
}

export function getWallet(signal?: AbortSignal): Promise<WalletBalanceResponse> {
  return request<WalletBalanceResponse>('/providers/me/wallet', {
    auth: true,
    signal,
  });
}

export function getWalletLedger(
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<Paginated<WalletEntryResponse>> {
  const query = new URLSearchParams();
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  const suffix = query.toString();

  return request<Paginated<WalletEntryResponse>>(
    `/providers/me/wallet/ledger${suffix ? `?${suffix}` : ''}`,
    { auth: true, signal },
  );
}

export function listPayouts(
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<Paginated<PayoutResponse>> {
  const query = new URLSearchParams();
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  const suffix = query.toString();

  return request<Paginated<PayoutResponse>>(
    `/providers/me/payouts${suffix ? `?${suffix}` : ''}`,
    { auth: true, signal },
  );
}

/**
 * The registered bank account, or null when none is set.
 *
 * A 404 here is a normal state, not an error: a provider who has not yet
 * given Vaghty an IBAN has no account, and the earnings screen has a specific
 * thing to say about that. Translating it to null keeps that branch out of
 * every caller's error handling.
 */
export async function getPayoutAccount(
  signal?: AbortSignal,
): Promise<PayoutAccountResponse | null> {
  try {
    return await request<PayoutAccountResponse>('/providers/me/payout-account', {
      auth: true,
      signal,
    });
  } catch (error) {
    if (error instanceof ApiError && error.code === 'NOT_FOUND') return null;
    throw error;
  }
}

export function registerPayoutAccount(
  payload: RegisterPayoutAccountDto,
): Promise<PayoutAccountResponse> {
  return request<PayoutAccountResponse>('/providers/me/payout-account', {
    method: 'POST',
    body: payload,
    auth: true,
  });
}

/**
 * Asks the gateway to confirm the IBAN belongs to the national code given.
 *
 * Separate from registration on purpose — verification is an outbound call to
 * Vandar that can fail for reasons the provider can act on (a typo) and
 * reasons they cannot (the gateway being down), and folding it into the POST
 * would make a transient gateway outage look like a rejected IBAN.
 */
export function verifyPayoutAccount(): Promise<PayoutAccountResponse> {
  return request<PayoutAccountResponse>('/providers/me/payout-account/verify', {
    method: 'POST',
    auth: true,
  });
}

/**
 * Asks the client to pay the remainder online instead of at the chair.
 *
 * Creates a settlement request the client can pay from a link; it expires, so
 * the provider can re-request. Returns the request rather than a URL because
 * the client is the one who pays it.
 */
export function requestSettlement(
  reservationId: string,
): Promise<SettlementRequestResponse> {
  return request<SettlementRequestResponse>(
    `/providers/me/reservations/${reservationId}/request-settlement`,
    { method: 'POST', auth: true },
  );
}

/**
 * Records that the client paid the remainder in cash.
 *
 * The honest counterpart to the request above: most remainders in this market
 * are paid in cash at the chair, and a booking whose remainder is permanently
 * "pending" because it was settled off-platform is a reporting lie.
 */
export function markSettledOffline(reservationId: string): Promise<void> {
  return request<void>(
    `/providers/me/reservations/${reservationId}/mark-settled-offline`,
    { method: 'POST', auth: true },
  );
}
