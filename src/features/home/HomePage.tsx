import { Link } from 'wouter';
import { Card, CardTitle } from '@/components/Card';
import { Button } from '@/components/Button';
import { Skeleton } from '@/components/Skeleton';
import { EmptyState, ErrorState } from '@/components/States';
import { StatusChip } from '@/components/StatusChip';
import { CalendarIcon, CopyIcon, PlusIcon } from '@/components/icons';
import { useToast } from '@/components/Toast';
import { useAgenda } from '@/features/calendar/useAgenda';
import { occupiesSlot } from '@/features/calendar/calendarMath';
import { useSession } from '@/auth/session';
import { usePolling } from '@/lib/usePolling';
import { useConnectivity } from '@/lib/useConnectivity';
import { usePlatformConfig } from '@/lib/usePlatformConfig';
import { PaymentsDisabledNotice } from '@/components/PaymentsDisabledNotice';
import { useNow } from '@/lib/useNow';
import { formatCount, formatToman } from '@/lib/format';
import { strings } from '@/lib/strings';
import { jalaliDayLabel, tehranTimeLabel, todayInTehran } from '@/lib/time';
import { CLIENTS_BASE_URL } from '@/lib/env';
import { STATUS_TONE } from '@/features/bookings/statusTone';
import type { ProviderReservation } from '@/api/types';

export function HomePage() {
  const { provider } = useSession();
  const today = todayInTehran();
  const agenda = useAgenda(today, today);
  // Paused while the API is unreachable; resumes with an immediate catch-up
  // call. See CalendarPage for the same reasoning.
  const connectivity = useConnectivity();
  usePolling(agenda.refetch, 30_000, connectivity === 'online');
  const { paymentsEnabled } = usePlatformConfig();

  const reservations = (agenda.data?.reservations ?? [])
    .slice()
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const active = reservations.filter((r) => occupiesSlot(r.status));
  const now = useNow();
  const upcoming = active.filter((r) => new Date(r.endTime).getTime() >= now);
  const next = upcoming[0];

  // Revenue counts only what the provider will actually be paid for. A held
  // booking has not been paid yet and a cancellation pays nothing, so folding
  // either into "today's earnings" would overstate it.
  const earnedRial = active
    .filter((r) => r.status !== 'held')
    .reduce((sum, r) => sum + r.totalPriceRial, 0);

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1>
          {provider?.displayName ? `سلام، ${provider.displayName}` : 'خانه'}
        </h1>
        <p className="mt-1 text-sm text-(--color-text-soft)">
          {jalaliDayLabel(today)}
        </p>
      </header>

      {!paymentsEnabled && <PaymentsDisabledNotice compact />}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile
          label="نوبت‌های امروز"
          value={formatCount(active.length)}
          loading={agenda.loading && !agenda.data}
        />
        <StatTile
          label="باقی‌مانده"
          value={formatCount(upcoming.length)}
          loading={agenda.loading && !agenda.data}
        />
        <StatTile
          label="درآمد امروز"
          value={formatToman(earnedRial)}
          loading={agenda.loading && !agenda.data}
        />
      </div>

      {next && (
        <Card glass>
          <CardTitle>نوبت بعدی</CardTitle>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-lg font-bold">
                {next.clientName ?? 'بدون نام'}
              </p>
              <p className="vg-num mt-0.5 text-sm text-(--color-text-soft)">
                {tehranTimeLabel(new Date(next.startTime))} ·{' '}
                {formatToman(next.totalPriceRial)}
              </p>
            </div>
            <Link href={`/bookings/${next.id}`}>
              <Button variant="secondary" size="sm">
                جزئیات
              </Button>
            </Link>
          </div>
        </Card>
      )}

      <Card>
        <CardTitle
          action={
            <Link
              href="/calendar"
              className="text-xs font-bold text-(--color-accent)"
            >
              تقویم کامل
            </Link>
          }
        >
          برنامه امروز
        </CardTitle>

        {agenda.loading && !agenda.data && (
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        )}

        {agenda.error && (
          <ErrorState
            title="برنامه بارگذاری نشد"
            description={agenda.error}
            onRetry={agenda.refetch}
          />
        )}

        {agenda.data && reservations.length === 0 && (
          <EmptyState
            icon={<CalendarIcon />}
            title="امروز نوبتی ندارید"
            description="لینک نوبت‌دهی‌تان را با مشتری‌ها به اشتراک بگذارید."
          />
        )}

        {reservations.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {reservations.map((reservation) => (
              <ReservationRow key={reservation.id} reservation={reservation} />
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardTitle>دسترسی سریع</CardTitle>
        <div className="flex flex-wrap gap-2">
          <Link href="/services">
            <Button variant="secondary" size="sm" icon={<PlusIcon />}>
              افزودن خدمت
            </Button>
          </Link>
          <Link href="/schedule">
            <Button variant="secondary" size="sm">
              ساعات کاری
            </Button>
          </Link>
          {provider?.username && <ShareLinkButton username={provider.username} />}
        </div>
      </Card>
    </div>
  );
}

function StatTile({
  label,
  value,
  loading,
}: {
  label: string;
  value: string;
  loading: boolean;
}) {
  return (
    <div className="vg-glass rounded-(--radius-lg) px-4 py-3.5">
      <p className="text-xs text-(--color-text-soft)">{label}</p>
      {loading ? (
        <Skeleton className="mt-1.5 h-6 w-20" />
      ) : (
        <p className="vg-num mt-1 text-xl font-bold">{value}</p>
      )}
    </div>
  );
}

function ReservationRow({ reservation }: { reservation: ProviderReservation }) {
  return (
    <li>
      <Link
        href={`/bookings/${reservation.id}`}
        className="flex items-center gap-3 rounded-(--radius-md) px-2.5 py-2.5 transition-colors duration-(--duration-fast) hover:bg-(--color-surface-hover)"
      >
        <span className="vg-num w-12 shrink-0 text-sm font-bold">
          {tehranTimeLabel(new Date(reservation.startTime))}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-(--color-text)">
            {reservation.clientName ?? 'بدون نام'}
          </span>
          <span className="vg-num block text-xs text-(--color-text-soft)">
            {formatToman(reservation.totalPriceRial)}
          </span>
        </span>
        <StatusChip tone={STATUS_TONE[reservation.status]}>
          {strings.status[reservation.status]}
        </StatusChip>
      </Link>
    </li>
  );
}

function ShareLinkButton({ username }: { username: string }) {
  const toast = useToast();
  const url = `${CLIENTS_BASE_URL}/${username}`;
  return (
    <Button
      variant="secondary"
      size="sm"
      icon={<CopyIcon />}
      onClick={() => {
        navigator.clipboard
          .writeText(url)
          .then(() => toast.show(strings.common.copied))
          .catch(() => toast.show('کپی نشد.', 'error'));
      }}
    >
      کپی لینک نوبت‌دهی
    </Button>
  );
}
