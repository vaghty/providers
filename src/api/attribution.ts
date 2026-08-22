import { query, request } from '@/api/http';
import type {
  AddKnownClientsResponse,
  Deeplink,
  KnownClient,
  KnownClientEntryDto,
  Paginated,
} from '@/api/types';

/**
 * Commission fairness — the roster and the links that make a booking free.
 *
 * ── WHY THIS MODULE EXISTS AT ALL ─────────────────────────────────────────
 *
 * Vaghty charges commission for bringing a provider a client it did not have.
 * A provider who brings their own client owes nothing on that booking, and
 * the platform has exactly two ways to know: the client's phone is on the
 * provider's roster, or the booking arrived through the provider's own link.
 *
 * Until this file existed neither could be populated from the panel, so
 * every such booking was billed commission the provider did not owe. That is
 * not a missing convenience — it is an incorrect invoice, and it is the
 * fastest available way to lose the first cohort of providers.
 *
 * ── THE ANTI-ABUSE RULE, WHICH THE UI MUST STATE HONESTLY ─────────────────
 *
 * A roster entry only suppresses commission for bookings made AFTER it was
 * registered (`KnownClientResponse.registeredAt`). Otherwise a provider could
 * import their entire booking history the moment an invoice arrived and
 * retroactively zero it. Hiding that rule would be worse than not having the
 * feature: a provider who discovers it from an invoice concludes the platform
 * moved the goalposts. The screen says it up front instead.
 */

/* ------------------------------ roster ------------------------------- */

export function listKnownClients(
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<Paginated<KnownClient>> {
  return request<Paginated<KnownClient>>(
    `/providers/me/known-clients${query({ ...params })}`,
    { auth: true, signal },
  );
}

/**
 * Bulk by design, even for one entry.
 *
 * The server caps a request at 500 and reports `requested` against `added`,
 * because re-importing a number that is already on the roster KEEPS its
 * original registration date rather than refreshing it. A provider who pastes
 * their contact list twice must not silently reset every entry's eligibility
 * to today, and the two counts are what lets the UI say "40 numbers, 3 new"
 * instead of implying all 40 just became exempt.
 */
export function addKnownClients(
  clients: KnownClientEntryDto[],
): Promise<AddKnownClientsResponse> {
  return request<AddKnownClientsResponse>('/providers/me/known-clients', {
    method: 'POST',
    auth: true,
    body: { clients },
  });
}

export function removeKnownClient(id: string): Promise<void> {
  return request<void>(`/providers/me/known-clients/${id}`, {
    method: 'DELETE',
    auth: true,
  });
}

/* ------------------------------- links ------------------------------- */

export function listDeeplinks(signal?: AbortSignal): Promise<Deeplink[]> {
  return request<Deeplink[]>('/providers/me/deeplinks', {
    auth: true,
    signal,
  });
}

export function createDeeplink(label?: string): Promise<Deeplink> {
  return request<Deeplink>('/providers/me/deeplinks', {
    method: 'POST',
    auth: true,
    body: { label },
  });
}

/** Revoking is not retroactive: bookings already taken through the link keep
 *  their attribution and stay commission-free. Only new arrivals stop being
 *  exempt. The confirm copy says so — a provider who thinks revoking claws
 *  back past exemptions will never revoke a leaked link. */
export function revokeDeeplink(id: string): Promise<void> {
  return request<void>(`/providers/me/deeplinks/${id}`, {
    method: 'DELETE',
    auth: true,
  });
}
