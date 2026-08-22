import { useCallback } from 'react';
import { getAgenda } from '@/api/providers';
import { useFetch } from '@/lib/useFetch';
import type {
  AgendaResponse,
  ProviderReservation,
  ScheduleException,
  WorkingHoursDay,
} from '@/api/types';

/**
 * Everything the calendar needs to paint a date range, in one round trip.
 *
 * ── WHAT THIS USED TO DO ──────────────────────────────────────────────────
 *
 * It composed the agenda from three separate endpoints — a paginated
 * reservation list, the weekly hours, and the exceptions — because B6 did not
 * exist yet. That version was written to return B6's exact shape precisely so
 * that adopting the real endpoint would be a change inside this hook and
 * nowhere else, which is what this is.
 *
 * Two things improve, and only one of them is about speed:
 *
 * 1. Three requests become one.
 * 2. The composed version paged the reservation list at 100 rows and silently
 *    dropped anything past it. A busy provider's month simply lost bookings,
 *    with nothing to say so. B6 is unpaginated and bounded by range length
 *    instead — a range over 62 days is refused outright, which is a visible
 *    failure rather than an invisible truncation.
 *
 * ── AND WHY THE KEY IS SHAPED LIKE THE URL ────────────────────────────────
 *
 * The home screen asks for today; the calendar asks for the visible month.
 * Both go through here, and when they ask for the SAME range — which is the
 * common case on the day view — the shared key means `useResource` dedupes
 * them into one in-flight request instead of two identical ones firing on the
 * same mount. That is D4-T15's actual acceptance criterion, and it works
 * because the key is derived from the request rather than from the caller.
 */
export function useAgenda(from: string, to: string) {
  const fetcher = useCallback(
    (signal?: AbortSignal): Promise<AgendaResponse> =>
      getAgenda(from, to, signal),
    [from, to],
  );

  return useFetch<AgendaResponse>(
    `providers/me/agenda?from=${from}&to=${to}`,
    fetcher,
  );
}

export type { ProviderReservation, ScheduleException, WorkingHoursDay };
