import { query, request } from '@/api/http';
import type {
  ListClientsQuery,
  Paginated,
  ProviderClient,
  ProviderClientDetail,
} from '@/api/types';

/**
 * The CRM endpoints (B4–B5).
 *
 * Deliberately a separate module from `attribution.ts`, which also deals in
 * "this provider's clients". The two answer different questions and must not
 * be confused: attribution's roster is a **commission** record — phones the
 * provider declared as their own, which may include people who have never
 * booked — while this is the **relationship** record, derived from actual
 * bookings. A phone can be on one and not the other, both, or neither, and
 * merging them into one client module would invite exactly that conflation.
 */

export function listClients(
  params: ListClientsQuery,
  signal?: AbortSignal,
): Promise<Paginated<ProviderClient>> {
  return request<Paginated<ProviderClient>>(
    `/providers/me/clients${query({ ...params })}`,
    { auth: true, signal },
  );
}

export function getClient(
  id: string,
  signal?: AbortSignal,
): Promise<ProviderClientDetail> {
  return request<ProviderClientDetail>(
    `/providers/me/clients/${encodeURIComponent(id)}`,
    { auth: true, signal },
  );
}
