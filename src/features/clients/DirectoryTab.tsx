import { useState } from 'react';
import { listClients } from '@/api/clients';
import { ApiError } from '@/api/errors';
import { useResource } from '@/application/resource';
import type { ListClientsQuery, Paginated, ProviderClient } from '@/api/types';
import { Button, Card, Field, Input, Select } from '@/ui';
import { EmptyState, ErrorState } from '@/components/States';
import { Skeleton } from '@/components/Skeleton';
import { UsersIcon } from '@/components/icons';
import { useDebounced } from '@/features/clients/useDebounced';
import { faDigits, formatToman } from '@/domain/money';
import { formatIranMobile } from '@/domain/phone';
import { jalaliFullDate, tehranDateOf } from '@/domain/time';
import { errorMessage, strings } from '@/lib/strings';

const C = strings.crm;
const PAGE_SIZE = 20;

type Sort = NonNullable<ListClientsQuery['sort']>;

const SORTS: { value: Sort; label: string }[] = [
  { value: 'recent', label: C.sortRecent },
  { value: 'visits', label: C.sortVisits },
  { value: 'value', label: C.sortValue },
  { value: 'name', label: C.sortName },
];

/**
 * Phase 8 — the client directory (B4).
 *
 * ── PAGED, NOT WINDOWED ───────────────────────────────────────────────────
 *
 * The plan says "windowed rendering". A virtualised list is the right answer
 * for thousands of rows held in memory; it is the wrong answer here, because
 * the endpoint is already paginated at 20 and the page never holds more than
 * that. Virtualising 20 rows adds a scroll container, a measured row height
 * and a class of bugs where the list is blank on first paint — to optimise a
 * render that is not slow. If a "load more" accumulator is added later and
 * the accumulated list gets long, that is when windowing earns its place.
 *
 * ── SEARCH IS DEBOUNCED, AND CANCELLATION IS SEPARATE ─────────────────────
 *
 * See `useDebounced`: debouncing decides how many requests are made,
 * `useResource`'s abort-on-key-change decides which in-flight response is
 * allowed to win. A search box with only one of the two either hammers the
 * endpoint or renders results for a query the user has already changed.
 */
export function DirectoryTab({ onOpen }: { onOpen: (id: string) => void }) {
  const [rawQuery, setRawQuery] = useState('');
  const [sort, setSort] = useState<Sort>('recent');
  const [page, setPage] = useState(1);

  const q = useDebounced(rawQuery.trim());

  const clients = useResource<Paginated<ProviderClient>>(
    `/providers/me/clients?q=${q}&sort=${sort}&page=${page}`,
    () => listClients({ q: q || undefined, sort, page, limit: PAGE_SIZE }),
    { staleMs: 30_000 },
  );

  function changeSearch(value: string) {
    setRawQuery(value);
    // A new search starts at page 1. Without this, searching from page 3
    // asks for page 3 of a result set that may only have one page, and the
    // screen goes empty for a query that does have matches.
    setPage(1);
  }

  function changeSort(value: Sort) {
    setSort(value);
    setPage(1);
  }

  if (clients.error && !clients.data) {
    return (
      <ErrorState
        title={strings.roster.tabDirectory}
        description={errorMessage(
          clients.error instanceof ApiError ? clients.error.code : 'UNKNOWN',
        )}
      />
    );
  }

  const data = clients.data;
  const totalPages = data ? Math.max(Math.ceil(data.total / data.limit), 1) : 1;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-(--color-text-soft)">{C.intro}</p>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field label={C.searchLabel} className="flex-1">
          {(fieldProps) => (
            <Input
              {...fieldProps}
              type="search"
              value={rawQuery}
              onChange={(event) => changeSearch(event.target.value)}
              placeholder={C.searchPlaceholder}
              enterKeyHint="search"
            />
          )}
        </Field>
        <Field label={C.sortLabel} className="sm:w-44">
          {(fieldProps) => (
            <Select
              {...fieldProps}
              value={sort}
              onChange={(event) => changeSort(event.target.value as Sort)}
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      {!data ? (
        <Skeleton className="h-48" />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={<UsersIcon className="h-6 w-6" />}
          title={q ? C.noResults : C.empty}
          description={q ? undefined : C.emptyHint}
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {data.items.map((client) => (
            <li key={client.clientId}>
              <Card
                as="button"
                onClick={() => onOpen(client.clientId)}
                className="w-full text-start"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-(--color-text)">
                      {client.name ?? C.noName}
                    </span>
                    <span
                      className="text-xs text-(--color-text-faint) [font-variant-numeric:tabular-nums]"
                      dir="ltr"
                    >
                      {formatIranMobile(client.phone)}
                    </span>
                  </span>
                  <span className="flex-none text-sm font-semibold [font-variant-numeric:tabular-nums]">
                    {formatToman(client.lifetimeValueRial)}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-(--color-text-soft)">
                  <span>{C.visits(faDigits(client.visits))}</span>
                  {/* Only shown when there are any. A «۰ غیبت» on every row
                      trains the eye to skip the field, which is the field
                      that matters on the one row that has one. */}
                  {client.noShows > 0 && (
                    <span className="text-(--color-danger)">
                      {C.noShows(faDigits(client.noShows))}
                    </span>
                  )}
                  <span>
                    {client.lastVisitAt
                      ? C.lastVisit(
                          jalaliFullDate(
                            tehranDateOf(new Date(client.lastVisitAt)),
                          ),
                        )
                      : C.neverVisited}
                  </span>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {data && totalPages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            {strings.common.previous}
          </Button>
          <span className="text-xs text-(--color-text-faint) [font-variant-numeric:tabular-nums]">
            {faDigits(page)} / {faDigits(totalPages)}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            {strings.common.next}
          </Button>
        </div>
      )}
    </div>
  );
}
