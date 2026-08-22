import { getEarnings, getWalletLedger, listPayouts } from '@/api/money';
import { ApiError } from '@/api/errors';
import { useResource } from '@/application/resource';
import type {
  EarningsResponse,
  Paginated,
  PayoutResponse,
  WalletEntryResponse,
} from '@/api/types';
import {
  Callout,
  Card,
  CardTitle,
  Stat,
  StatGrid,
  Tag,
} from '@/ui';
import { EmptyState, ErrorState } from '@/components/States';
import { Skeleton } from '@/components/Skeleton';
import { PayoutAccountCard } from '@/features/earnings/PayoutAccountCard';
import { formatToman } from '@/domain/money';
import { jalaliDayLabel, jalaliDayMonth, tehranDateOf } from '@/domain/time';
import { errorMessage, strings } from '@/lib/strings';

const LEDGER_PAGE_SIZE = 20;
const PAYOUT_PAGE_SIZE = 12;

/**
 * Falls back to the raw reason code rather than to a generic "transaction".
 *
 * The reasons come from the backend's ledger and new ones get added there. A
 * row reading `instant_settlement_fee` is ugly, but it tells the provider and
 * a support agent what happened; a row reading «تراکنش» hides it from both.
 */
function reasonLabel(reason: string): string {
  return strings.money.ledgerReason[reason] ?? reason;
}

/**
 * The provider's money, end to end.
 *
 * ── WHAT THIS REPLACES ────────────────────────────────────────────────────
 *
 * A `Placeholder` reading «این صفحه در فاز ۹ ساخته می‌شود». Meanwhile the
 * backend had `/providers/me/wallet`, `/wallet/ledger`, `/payouts` and
 * `/payout-account` all built, tested and callable — the dashboard simply had
 * no screen that called any of them, so a provider could not find out what
 * they had earned, what was owed to them, or why they had not been paid.
 *
 * ── THE ORDER OF THIS SCREEN IS THE ARGUMENT ──────────────────────────────
 *
 * 1. The four numbers, because that is the question.
 * 2. Why a payout is blocked, if it is — immediately under the number the
 *    provider cannot withdraw, not three taps away in Settings.
 * 3. The bank account, which is how they unblock it.
 * 4. History: payouts, then the wallet ledger.
 *
 * A provider who cannot withdraw and is not told why concludes the platform
 * is keeping their money.
 */
export function EarningsPage() {
  const earnings = useResource<EarningsResponse>(
    '/providers/me/earnings',
    () => getEarnings(),
    // Moves only when settlement or a payout runs, neither of which happens
    // while someone is looking at the screen.
    { staleMs: 60_000 },
  );

  const payouts = useResource<Paginated<PayoutResponse>>(
    '/providers/me/payouts',
    () => listPayouts({ limit: PAYOUT_PAGE_SIZE }),
    { staleMs: 60_000 },
  );

  const ledger = useResource<Paginated<WalletEntryResponse>>(
    '/providers/me/wallet/ledger',
    () => getWalletLedger({ limit: LEDGER_PAGE_SIZE }),
    { staleMs: 60_000 },
  );

  if (earnings.error && !earnings.data) {
    return (
      <ErrorState
        title={strings.money.title}
        description={errorMessage(
          earnings.error instanceof ApiError ? earnings.error.code : 'UNKNOWN',
        )}
      />
    );
  }

  const data = earnings.data;

  return (
    <div className="flex flex-col gap-4">
      <h1>{strings.money.title}</h1>

      {/* ------------------------- the four numbers ------------------------ */}
      {!data ? (
        <Skeleton className="h-32 w-full rounded-(--radius-lg)" />
      ) : (
        <StatGrid>
          <Stat
            label={strings.money.available}
            value={formatToman(data.availableRial)}
            // A negative wallet is a debt, not an achievement. Toned as such
            // so it never reads as money waiting to be collected.
            tone={data.availableRial < 0 ? 'negative' : 'accent'}
            meta={
              data.availableRial < 0
                ? strings.money.negativeBalance
                : strings.money.availableHint
            }
          />
          <Stat
            label={strings.money.pending}
            value={formatToman(data.pendingRial)}
            meta={strings.money.pendingHint}
          />
          <Stat
            label={strings.money.paidOut}
            value={formatToman(data.paidOutRial)}
          />
          <Stat
            label={strings.money.lifetime}
            value={formatToman(data.lifetimeRial)}
            meta={`${strings.money.platformFee}: ${formatToman(data.platformFeeRial)}`}
          />
        </StatGrid>
      )}

      {/* --------------------- why a payout is blocked --------------------- */}
      {data?.payoutBlockedReason === 'negative_balance' && (
        <Callout tone="negative" title={strings.money.negativeBalance}>
          {strings.money.negativeBalanceHint}
        </Callout>
      )}

      {data?.nextPayoutAt && (
        <Callout tone="accent" title={strings.money.nextPayout}>
          {jalaliDayLabel(tehranDateOf(new Date(data.nextPayoutAt)))}
        </Callout>
      )}

      {data && !data.payoutReady && data.payoutBlockedReason !== 'negative_balance' && (
        <Callout>{strings.money.nextPayoutNone}</Callout>
      )}

      {/* -------------------------- bank account --------------------------- */}
      <PayoutAccountCard />

      {/* -------------------------- payout history ------------------------- */}
      <Card>
        <CardTitle>{strings.money.payoutsTitle}</CardTitle>
        {payouts.isLoading && !payouts.data ? (
          <Skeleton className="h-20 w-full rounded-(--radius-md)" />
        ) : !payouts.data || payouts.data.items.length === 0 ? (
          <EmptyState title={strings.money.payoutsEmpty} />
        ) : (
          <ul className="flex flex-col">
            {payouts.data.items.map((payout) => (
              <li
                key={payout.id}
                className="flex items-baseline justify-between gap-3 border-b border-(--color-hair) py-3 last:border-b-0"
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="text-sm text-(--color-text)">
                    {strings.money.payoutPeriod(
                      jalaliDayMonth(payout.periodStart),
                      jalaliDayMonth(payout.periodEnd),
                    )}
                  </span>
                  <span className="text-xs text-(--color-text-soft)">
                    {strings.money.payoutStatus[payout.status] ?? payout.status}
                  </span>
                </span>
                <span className="vg-num text-sm font-bold">
                  {formatToman(payout.totalAmountRial)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* --------------------------- wallet ledger ------------------------- */}
      <Card>
        <CardTitle>{strings.money.ledgerTitle}</CardTitle>
        {ledger.isLoading && !ledger.data ? (
          <Skeleton className="h-20 w-full rounded-(--radius-md)" />
        ) : !ledger.data || ledger.data.items.length === 0 ? (
          <EmptyState title={strings.money.ledgerEmpty} />
        ) : (
          <ul className="flex flex-col">
            {ledger.data.items.map((entry) => {
              const credited = entry.amountRial >= 0;
              return (
                <li
                  key={entry.id}
                  className="flex items-baseline justify-between gap-3 border-b border-(--color-hair) py-3 last:border-b-0"
                >
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="truncate text-sm text-(--color-text)">
                      {reasonLabel(entry.reason)}
                    </span>
                    <span className="text-xs text-(--color-text-soft)">
                      {jalaliDayLabel(tehranDateOf(new Date(entry.occurredAt)))}
                    </span>
                  </span>
                  {/* Signed AND toned — a credit that is only green is
                      invisible to roughly one man in twelve. */}
                  <Tag tone={credited ? 'positive' : 'negative'}>
                    {credited ? '+' : '−'}
                    {formatToman(Math.abs(entry.amountRial))}
                  </Tag>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
