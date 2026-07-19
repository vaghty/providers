import { useState } from 'react';
import { Link } from 'wouter';
import { Button } from '@/components/Button';
import { Card, CardTitle } from '@/components/Card';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Textarea } from '@/components/Field';
import { Sheet } from '@/components/Sheet';
import { Skeleton } from '@/components/Skeleton';
import { ErrorState } from '@/components/States';
import { StatusChip } from '@/components/StatusChip';
import { useToast } from '@/components/Toast';
import {
  CheckIcon,
  ChevronStartIcon,
  CloseIcon,
  PhoneIcon,
} from '@/components/icons';
import { cancelReservation, getReservation, recordOutcome } from '@/api/providers';
import { useFetch } from '@/lib/useFetch';
import { useNow } from '@/lib/useNow';
import { describeError, strings } from '@/lib/strings';
import { formatDuration, formatPhone, formatToman } from '@/lib/format';
import { tehranDateTimeLabel, tehranTimeLabel } from '@/lib/time';
import { STATUS_TONE } from '@/features/bookings/statusTone';
import {
  canCancel,
  canRecordOutcome,
  canSeeClientPhone,
  moneyBreakdown,
} from '@/features/bookings/reservationActions';
import type { ReservationDetail } from '@/api/types';

const REASON_MIN = 10;
const REASON_MAX = 1000;

export function BookingDetailPage({ id }: { id: string }) {
  const toast = useToast();
  // useNow yields a timestamp; the action rules take Dates.
  const nowMs = useNow(30_000);
  const state = useFetch<ReservationDetail>(
    (signal) => getReservation(id, signal),
    [id],
  );
  const [busy, setBusy] = useState(false);
  const [confirmOutcome, setConfirmOutcome] = useState<
    'completed' | 'no_show_client' | null
  >(null);
  const [cancelling, setCancelling] = useState(false);

  const booking = state.data;

  async function submitOutcome(outcome: 'completed' | 'no_show_client') {
    setBusy(true);
    try {
      const updated = await recordOutcome(id, outcome);
      // The API returns the updated entity, so the screen refreshes without a
      // second round-trip or a skeleton flash.
      state.setData(updated);
      setConfirmOutcome(null);
      toast.show('نتیجه ثبت شد.');
    } catch (cause) {
      toast.show(describeError(cause), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function submitCancel(reason: string) {
    setBusy(true);
    try {
      await cancelReservation(id, reason);
      setCancelling(false);
      state.refetch();
      toast.show('نوبت لغو شد.', 'error');
    } catch (cause) {
      toast.show(describeError(cause), 'error');
    } finally {
      setBusy(false);
    }
  }

  if (state.loading && !booking) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-32 w-full rounded-(--radius-lg)" />
        <Skeleton className="h-40 w-full rounded-(--radius-lg)" />
      </div>
    );
  }

  if (state.error || !booking) {
    return (
      <div className="vg-panel">
        <ErrorState
          title="نوبت پیدا نشد"
          description={state.error ?? undefined}
          onRetry={state.refetch}
        />
      </div>
    );
  }

  const end = new Date(booking.endTime);
  const now = new Date(nowMs);
  const money = moneyBreakdown(booking.totalPriceRial, booking.bookingFeeRial);
  const outcome = canRecordOutcome(booking.status, end, now);
  const cancellable = canCancel(booking.status);
  const clientPhone = canSeeClientPhone(booking.status)
    ? booking.clientPhone
    : undefined;

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/bookings"
        className="inline-flex items-center gap-1 text-sm text-(--color-text-soft)"
      >
        <ChevronStartIcon />
        {strings.nav.bookings}
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1>{booking.clientName ?? 'بدون نام'}</h1>
          <p className="vg-num mt-1 text-sm text-(--color-text-soft)">
            {tehranDateTimeLabel(booking.startTime)} تا {tehranTimeLabel(end)} ·{' '}
            {formatDuration(booking.totalDurationMin)}
          </p>
        </div>
        <StatusChip tone={STATUS_TONE[booking.status]}>
          {strings.status[booking.status]}
        </StatusChip>
      </header>

      {/* ------------------------------ money ------------------------------ */}
      <Card>
        <CardTitle>مبلغ</CardTitle>
        {money.isFree ? (
          <p className="text-sm text-(--color-text-soft)">
            این نوبت رایگان است — نه مشتری مبلغی پرداخت کرده و نه کارمزدی ثبت
            شده است.
          </p>
        ) : (
          <dl className="flex flex-col gap-2 text-sm">
            <Row label="قیمت خدمت" value={formatToman(money.servicePriceRial)} />
            {/* The fee is always its own line — never folded into the service
                price. That rule is what makes "you keep the full service
                price" verifiable rather than merely asserted. */}
            <Row
              label="کارمزد وقتی (از مشتری)"
              value={formatToman(money.bookingFeeRial)}
              muted
            />
            <Row
              label="پرداخت مشتری"
              value={formatToman(money.clientTotalRial)}
              muted
            />
            <div className="mt-1 border-t border-(--color-hair) pt-2">
              <Row
                label="سهم شما"
                value={formatToman(money.providerReceivesRial)}
                strong
              />
            </div>
          </dl>
        )}
      </Card>

      {/* ---------------------------- line items --------------------------- */}
      <Card>
        <CardTitle>خدمات</CardTitle>
        <ul className="flex flex-col gap-2 text-sm">
          {booking.lineItems.map((item) => (
            <li
              key={item.serviceId}
              className="flex items-center justify-between gap-3"
            >
              <span>
                <span className="font-bold">{item.name}</span>
                <span className="ms-2 text-xs text-(--color-text-soft)">
                  {formatDuration(item.durationMin)}
                </span>
              </span>
              <span className="vg-num">
                {item.priceRial === 0
                  ? strings.payments.free
                  : formatToman(item.priceRial)}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-(--color-text-faint)">
          قیمت و مدت هر خدمت در لحظه رزرو ثبت شده و با تغییرات بعدی عوض نمی‌شود.
        </p>
      </Card>

      {/* ------------------------------ client ----------------------------- */}
      <Card>
        <CardTitle>مشتری</CardTitle>
        <p className="font-bold">{booking.clientName ?? 'بدون نام'}</p>
        {clientPhone ? (
          <div className="mt-2 flex flex-wrap gap-2">
            <a
              href={`tel:${clientPhone}`}
              className="inline-flex h-9 items-center gap-2 rounded-(--radius-md) border border-(--color-border) px-3 text-sm font-bold"
            >
              <PhoneIcon />
              <span className="vg-num">{formatPhone(clientPhone)}</span>
            </a>
            <a
              href={`sms:${clientPhone}`}
              className="inline-flex h-9 items-center rounded-(--radius-md) border border-(--color-border) px-3 text-sm font-bold"
            >
              پیامک
            </a>
          </div>
        ) : (
          // Mirrors the backend's phone-exposure rule rather than rendering an
          // empty field the provider would read as missing data.
          <p className="mt-2 text-xs text-(--color-text-soft)">
            شماره تماس پس از قطعی‌شدن نوبت نمایش داده می‌شود.
          </p>
        )}
      </Card>

      {booking.cancellationReason && (
        <Card>
          <CardTitle>دلیل لغو</CardTitle>
          <p className="text-sm text-(--color-text-soft)">
            {booking.cancellationReason}
          </p>
        </Card>
      )}

      {/* ----------------------------- actions ----------------------------- */}
      {(outcome.allowed || cancellable.allowed) && (
        <Card>
          <CardTitle>اقدامات</CardTitle>
          <div className="flex flex-wrap gap-2">
            {outcome.allowed && (
              <>
                <Button
                  icon={<CheckIcon />}
                  onClick={() => setConfirmOutcome('completed')}
                >
                  انجام شد
                </Button>
                <Button
                  variant="secondary"
                  icon={<CloseIcon />}
                  onClick={() => setConfirmOutcome('no_show_client')}
                >
                  مشتری نیامد
                </Button>
              </>
            )}
            {cancellable.allowed && (
              <Button variant="danger" onClick={() => setCancelling(true)}>
                لغو نوبت
              </Button>
            )}
          </div>
        </Card>
      )}

      {!outcome.allowed && outcome.reason === 'too_early' && (
        <p className="text-xs text-(--color-text-soft)">
          پس از پایان نوبت می‌توانید نتیجه آن را ثبت کنید.
        </p>
      )}
      {!outcome.allowed && outcome.reason === 'window_closed' && (
        <p className="text-xs text-(--color-text-soft)">
          مهلت ثبت نتیجه این نوبت گذشته و به‌صورت خودکار ثبت شده است.
        </p>
      )}

      <ConfirmDialog
        open={confirmOutcome !== null}
        title={confirmOutcome === 'completed' ? 'ثبت انجام نوبت' : 'ثبت عدم حضور'}
        description={
          confirmOutcome === 'completed' ? (
            money.isFree ? (
              'این نوبت به‌عنوان انجام‌شده ثبت می‌شود.'
            ) : (
              <>
                این نوبت انجام‌شده ثبت می‌شود و سهم شما به مبلغ{' '}
                <strong>{formatToman(money.providerReceivesRial)}</strong> برای
                تسویه آزاد می‌شود.
              </>
            )
          ) : (
            'عدم حضور مشتری ثبت می‌شود. سهم شما محفوظ می‌ماند، اما مشتری می‌تواند به این ثبت اعتراض کند.'
          )
        }
        confirmLabel={strings.common.confirm}
        loading={busy}
        onConfirm={() => confirmOutcome && void submitOutcome(confirmOutcome)}
        onCancel={() => setConfirmOutcome(null)}
      />

      {cancelling && (
        <CancelSheet
          money={money}
          busy={busy}
          onSubmit={(reason) => void submitCancel(reason)}
          onClose={() => setCancelling(false)}
        />
      )}
    </div>
  );
}

function Row({
  label,
  value,
  muted,
  strong,
}: {
  label: string;
  value: string;
  muted?: boolean;
  strong?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={muted ? 'text-(--color-text-soft)' : ''}>{label}</dt>
      <dd
        className={`vg-num ${strong ? 'text-base font-bold text-(--color-accent)' : muted ? 'text-(--color-text-soft)' : 'font-bold'}`}
      >
        {value}
      </dd>
    </div>
  );
}

function CancelSheet({
  money,
  busy,
  onSubmit,
  onClose,
}: {
  money: ReturnType<typeof moneyBreakdown>;
  busy: boolean;
  onSubmit: (reason: string) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const trimmed = reason.trim();
  const tooShort = trimmed.length > 0 && trimmed.length < REASON_MIN;

  return (
    <Sheet
      open
      onClose={onClose}
      title="لغو نوبت"
      placement="center"
      footer={
        <div className="flex gap-2">
          <Button
            variant="danger"
            block
            loading={busy}
            disabled={trimmed.length < REASON_MIN}
            onClick={() => onSubmit(trimmed)}
          >
            لغو نوبت
          </Button>
          <Button variant="secondary" block disabled={busy} onClick={onClose}>
            {strings.common.cancel}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Names the consequence in money terms. "Are you sure?" tells a
            provider nothing they did not already know when they tapped. */}
        <div className="rounded-(--radius-md) bg-(--color-danger-bg) px-3.5 py-3">
          <p className="text-sm font-bold text-(--color-danger)">
            این کار قابل بازگشت نیست
          </p>
          <p className="mt-1 text-xs leading-relaxed text-(--color-text-soft)">
            {money.isFree
              ? 'نوبت لغو می‌شود و به مشتری اطلاع داده می‌شود.'
              : `کل مبلغ ${formatToman(money.clientTotalRial)} به مشتری بازگردانده می‌شود، سهمی برای شما ثبت نمی‌شود و کارمزدی هم دریافت نمی‌گردد.`}
          </p>
        </div>

        <Textarea
          label="دلیل لغو"
          placeholder="مثلاً: بیماری، تعطیلی اضطراری…"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={REASON_MAX}
          error={tooShort ? `دلیل باید حداقل ۱۰ نویسه باشد.` : undefined}
          hint="این دلیل برای مشتری ارسال می‌شود."
          required
          autoFocus
        />
      </div>
    </Sheet>
  );
}
