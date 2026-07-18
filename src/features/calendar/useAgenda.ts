import { useCallback } from 'react';
import {
  getWorkingHours,
  listExceptions,
  listReservations,
} from '@/api/providers';
import { useFetch } from '@/lib/useFetch';
import { tehranDayEnd, tehranDayStart } from '@/lib/time';
import type {
  AgendaResponse,
  ProviderReservation,
  ScheduleException,
  WorkingHoursDay,
} from '@/api/types';

/** One page is plenty for a month of a single provider's bookings, and the
 *  backend caps `limit` at 100. If a provider ever exceeds this in one view,
 *  B6 (a proper unpaginated agenda endpoint) becomes required rather than
 *  merely nice — see providers/docs/roadmap.md §4. */
const PAGE_LIMIT = 100;

/**
 * Composes the agenda from three endpoints that exist today, rather than
 * blocking the calendar on B6. The shape returned matches what B6 will return,
 * so swapping to the single call later is a change inside this hook only.
 */
export function useAgenda(from: string, to: string) {
  const fetcher = useCallback(
    async (signal: AbortSignal): Promise<AgendaResponse> => {
      const [reservations, workingHours, exceptions] = await Promise.all([
        listReservations(
          {
            from: tehranDayStart(from).toISOString(),
            to: tehranDayEnd(to).toISOString(),
            limit: PAGE_LIMIT,
          },
          signal,
        ),
        getWorkingHours(signal),
        listExceptions(signal),
      ]);

      return {
        from,
        to,
        reservations: reservations.items,
        workingHours,
        exceptions,
      };
    },
    [from, to],
  );

  return useFetch<AgendaResponse>(fetcher, [from, to]);
}

export type { ProviderReservation, ScheduleException, WorkingHoursDay };
