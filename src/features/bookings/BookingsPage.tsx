import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Skeleton } from '@/components/Skeleton';
import { EmptyState, ErrorState } from '@/components/States';
import { StatusChip } from '@/components/StatusChip';
import { ListIcon, SearchIcon } from '@/components/icons';
import { listReservations } from '@/api/providers';
import { useFetch } from '@/lib/useFetch';
import { faDigits, formatToman } from '@/domain/money';
import { strings } from '@/lib/strings';
import { jalaliDayMonth, tehranDateOf, tehranTimeLabel } from '@/domain/time';
import { STATUS_TONE } from '@/features/bookings/statusTone';
import type { Paginated, ProviderReservation } from '@/api/types';
import { Button } from '@/ui';
import { PlusIcon } from '@/components/icons';

type Filter = 'upcoming' | 'past' | 'all';

const PAGE_SIZE = 20;

export function BookingsPage() {
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // The API filters by date range, not by "upcoming/past" — so the boundary is
  // computed here and sent as from/to. Recomputed per render is fine: it only
  // changes when the filter does.
  const range = useMemo(() => {
    const nowIso = new Date().toISOString();
    if (filter === 'upcoming') return { from: nowIso };
    if (filter === 'past') return { to: nowIso };
    return {};
  }, [filter]);

  const state = useFetch<Paginated<ProviderReservation>>(
    `providers/me/reservations?filter=${filter}&page=${page}`,
    (signal) => listReservations({ ...range, page, limit: PAGE_SIZE }, signal),
  );

  // Memoized because it feeds a useMemo dependency list: a fresh `[]` literal
  // every render would re-run the filter on every keystroke elsewhere.
  const items = useMemo(() => state.data?.items ?? [], [state.data]);
  const total = state.data?.total ?? 0;

  // Client-side only, over the current page. A server-side search needs a
  // backend parameter that does not exist; filtering the loaded page is honest
  // as long as the UI does not imply it searched everything.
  const visible = useMemo(() => {
    const term = search.trim();
    if (!term) return items;
    return items.filter((r) =>
      (r.clientName ?? '').toLowerCase().includes(term.toLowerCase()),
    );
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1>{strings.nav.bookings}</h1>
          <p className="mt-1 text-sm text-(--color-text-soft)">
            همه نوبت‌های ثبت‌شده، با امکان ثبت نتیجه و لغو.
          </p>
        </div>
        {/* The walk-in entry point lives HERE and not in the nav. It is an
            action taken while looking at the day's bookings — between two
            clients, with a third standing at the counter — not a destination
            somebody navigates to from a menu. */}
        <Link
          href="/bookings/walk-in"
          className="vg-btn vg-btn--secondary vg-btn--sm"
        >
          <PlusIcon />
          {strings.walkIn.open}
        </Link>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl<Filter>
          ariaLabel="فیلتر نوبت‌ها"
          value={filter}
          onChange={(next) => {
            setFilter(next);
            setPage(1);
          }}
          segments={[
            { value: 'upcoming', label: 'پیش‌رو' },
            { value: 'past', label: 'گذشته' },
            { value: 'all', label: 'همه' },
          ]}
        />
        <label className="relative ms-auto flex min-w-48 flex-1 items-center sm:flex-none">
          <span className="pointer-events-none absolute start-3 text-(--color-text-faint)">
            <SearchIcon />
          </span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="جستجوی نام مشتری"
            aria-label="جستجوی نام مشتری در این صفحه"
            className="h-9 w-full rounded-(--radius-md) border border-(--color-border) bg-(--color-surface) ps-9 pe-3 text-sm"
          />
        </label>
      </div>

      {state.loading && items.length === 0 && (
        <div className="flex flex-col gap-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-(--radius-lg)" />
          ))}
        </div>
      )}

      {state.error && (
        <div className="vg-panel">
          <ErrorState
            title="نوبت‌ها بارگذاری نشد"
            description={state.error}
            onRetry={state.refetch}
          />
        </div>
      )}

      {!state.loading && !state.error && items.length === 0 && (
        <div className="vg-panel">
          <EmptyState
            icon={<ListIcon />}
            title={
              filter === 'upcoming' ? 'نوبت پیش‌رویی ندارید' : 'نوبتی پیدا نشد'
            }
            description="وقتی مشتری از لینک شما نوبت بگیرد، اینجا نمایش داده می‌شود."
          />
        </div>
      )}

      {items.length > 0 && visible.length === 0 && (
        <div className="vg-panel">
          <EmptyState
            title="نتیجه‌ای در این صفحه نبود"
            description="جستجو فقط روی نوبت‌های همین صفحه انجام می‌شود."
          />
        </div>
      )}

      {visible.length > 0 && (
        <ul className="flex flex-col gap-2">
          {visible.map((reservation) => (
            <BookingRow key={reservation.id} reservation={reservation} />
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <Button
            size="sm"
            variant="secondary"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            {strings.common.previous}
          </Button>
          <span className="vg-num text-xs text-(--color-text-soft)">
            صفحه {faDigits(page)} از {faDigits(totalPages)}
          </span>
          <Button
            size="sm"
            variant="secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            {strings.common.next}
          </Button>
        </div>
      )}
    </div>
  );
}

function BookingRow({ reservation }: { reservation: ProviderReservation }) {
  const start = new Date(reservation.startTime);
  return (
    <li>
      <Link
        href={`/bookings/${reservation.id}`}
        className="vg-panel flex items-center gap-3 p-3.5 transition-colors duration-(--duration-fast) hover:bg-(--color-surface-hover)"
      >
        <span className="flex w-16 shrink-0 flex-col items-center">
          <span className="text-xs text-(--color-text-soft)">
            {jalaliDayMonth(tehranDateOf(start))}
          </span>
          <span className="vg-num text-sm font-bold">
            {tehranTimeLabel(start)}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">
            {reservation.clientName ?? 'بدون نام'}
          </span>
          <span className="vg-num block text-xs text-(--color-text-soft)">
            {reservation.totalPriceRial === 0
              ? strings.payments.free
              : formatToman(reservation.totalPriceRial)}
          </span>
        </span>
        <StatusChip tone={STATUS_TONE[reservation.status]}>
          {strings.status[reservation.status]}
        </StatusChip>
      </Link>
    </li>
  );
}
