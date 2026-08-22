import { useState } from 'react';
import { markSettledOffline, requestSettlement } from '@/api/money';
import { ApiError } from '@/api/errors';
import { mutate } from '@/application/resource';
import type { ProviderReservationMoneyResponse } from '@/api/types';
import { Button, Callout, Card, CardTitle, Tag, type Tone } from '@/ui';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useToast } from '@/components/Toast';
import { formatToman } from '@/domain/money';
import { errorMessage, strings } from '@/lib/strings';

type RemainderStatus = ProviderReservationMoneyResponse['remainderStatus'];

const STATUS_LABEL: Record<RemainderStatus, string> = {
  not_due: strings.money.remainderNotDue,
  pending: strings.money.remainderPending,
  paid_online: strings.money.remainderPaidOnline,
  settled_offline: strings.money.remainderSettledOffline,
  waived: strings.money.remainderWaived,
};

const STATUS_TONE: Record<RemainderStatus, Tone> = {
  not_due: 'neutral',
  // Not `negative`: an unpaid remainder before the appointment is the normal
  // state of every booking, not a problem. Red here would mark the whole
  // calendar as broken.
  pending: 'neutral',
  paid_online: 'positive',
  settled_offline: 'positive',
  waived: 'neutral',
};

interface RemainderCardProps {
  reservationId: string;
  money: ProviderReservationMoneyResponse;
  onChanged: () => void;
}

/**
 * The part the client pays at the chair.
 *
 * ── WHY BOTH BUTTONS EXIST ────────────────────────────────────────────────
 *
 * The remainder is, by design, outside the platform: the client owes it to
 * the provider in person and Vaghty neither holds it nor guarantees it. Two
 * things follow, and the screen has to support both:
 *
 * - **Request online.** Some providers would rather not handle cash, and
 *   sending a payment link is strictly better for them. This creates a
 *   settlement request the client can pay.
 * - **Record as cash.** Most remainders in this market are simply paid in
 *   notes. Without a way to say so, every completed booking stays "remainder
 *   pending" forever and the provider's own history becomes a lie — which is
 *   worse than not tracking it at all, because it looks like data.
 *
 * Recording cash is irreversible and moves nothing, so it is confirmed rather
 * than done on a single tap.
 */
export function RemainderCard({
  reservationId,
  money,
  onChanged,
}: RemainderCardProps) {
  const toast = useToast();
  const [busy, setBusy] = useState<'request' | 'offline' | null>(null);
  const [confirmOffline, setConfirmOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Nothing owed: a fully-prepaid booking, or a free one.
  if (money.remainderRial <= 0 && money.remainderStatus === 'not_due') {
    return null;
  }

  const settled =
    money.remainderStatus === 'paid_online' ||
    money.remainderStatus === 'settled_offline' ||
    money.remainderStatus === 'waived';

  async function run(kind: 'request' | 'offline') {
    setBusy(kind);
    setError(null);
    try {
      if (kind === 'request') {
        await requestSettlement(reservationId);
        toast.show(strings.money.requestSettlementDone);
      } else {
        await markSettledOffline(reservationId);
        toast.show(strings.money.markSettledOfflineDone);
      }
      // Both change the booking and the provider's money position, and the
      // earnings screen may already be cached from an earlier visit.
      mutate(`/providers/me/reservations/${reservationId}`);
      mutate('/providers/me/earnings');
      onChanged();
    } catch (err) {
      setError(errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN'));
    } finally {
      setBusy(null);
      setConfirmOffline(false);
    }
  }

  return (
    <Card>
      <CardTitle
        action={
          <Tag tone={STATUS_TONE[money.remainderStatus]}>
            {STATUS_LABEL[money.remainderStatus]}
          </Tag>
        }
      >
        {strings.money.remainderTitle}
      </CardTitle>

      <p className="vg-num text-lg font-bold">
        {formatToman(money.remainderRial)}
      </p>

      {error && <Callout tone="negative">{error}</Callout>}

      {!settled && (
        <div className="mt-1 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            busy={busy === 'request'}
            disabled={busy !== null}
            onClick={() => void run('request')}
          >
            {strings.money.requestSettlement}
          </Button>
          <Button
            variant="secondary"
            disabled={busy !== null}
            onClick={() => setConfirmOffline(true)}
          >
            {strings.money.markSettledOffline}
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={confirmOffline}
        title={strings.money.markSettledOffline}
        description={strings.money.markSettledOfflineConfirm}
        confirmLabel={strings.common.confirm}
        busy={busy === 'offline'}
        onConfirm={() => void run('offline')}
        onCancel={() => setConfirmOffline(false)}
      />
    </Card>
  );
}
