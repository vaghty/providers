import { getClient } from '@/api/clients';
import { ApiError } from '@/api/errors';
import { useResource } from '@/application/resource';
import type { ProviderClientDetail } from '@/api/types';
import { Button, Callout, Card, CardTitle, Stat, StatGrid, Tag } from '@/ui';
import { ErrorState } from '@/components/States';
import { Skeleton } from '@/components/Skeleton';
import { faDigits, formatDuration, formatToman } from '@/domain/money';
import { formatIranMobile } from '@/domain/phone';
import { jalaliFullDate, tehranDateOf } from '@/domain/time';
import { errorMessage, strings } from '@/lib/strings';

const C = strings.crm;

/**
 * Tier → the tone it reads as. `watch` is deliberately 'accent' rather than
 * a warning colour: it carries no financial effect, and colouring it like a
 * problem would have providers turning away clients the platform has not
 * penalised. The tier is always named in words alongside it regardless —
 * the tone is emphasis, never the message.
 */
const TIER_TONE = {
  new: 'neutral',
  good: 'positive',
  watch: 'accent',
  restricted: 'negative',
  suspended: 'negative',
} as const;

/**
 * One client's file: history, value, no-shows, credibility, roster status.
 *
 * ── THE CREDIBILITY BLOCK NEEDS ITS CAVEAT ────────────────────────────────
 *
 * `credibilityTier` is PLATFORM-WIDE — it is computed from this client's
 * behaviour everywhere, not from their behaviour with this provider. A
 * provider reading «مراقب» on a client who has never once missed an
 * appointment with them will otherwise conclude the platform is wrong about
 * their own customer, and the number that matters to them (`noShows`, right
 * above) says zero. The sentence explaining the difference is not optional
 * decoration; without it the panel is actively misleading.
 *
 * ── AND THE ROSTER LINE IS A BILLING FACT ─────────────────────────────────
 *
 * `onKnownClientRoster` decides whether this person's bookings carry
 * commission. It belongs on the client's file because that is where a
 * provider looks when they are asking "why was I charged for them" — not
 * only on the roster screen, which answers the opposite question.
 */
export function ClientDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const detail = useResource<ProviderClientDetail>(
    `/providers/me/clients/${id}`,
    () => getClient(id),
    { staleMs: 30_000 },
  );

  if (detail.error && !detail.data) {
    return (
      <div className="flex flex-col gap-3">
        <div>
          <Button variant="ghost" size="sm" onClick={onBack}>
            {C.back}
          </Button>
        </div>
        <ErrorState
          title={C.detailTitle}
          description={errorMessage(
            detail.error instanceof ApiError ? detail.error.code : 'UNKNOWN',
          )}
        />
      </div>
    );
  }

  const client = detail.data;
  if (!client) return <Skeleton className="h-64" />;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button variant="ghost" size="sm" onClick={onBack}>
          {C.back}
        </Button>
      </div>

      <Card>
        <div className="flex flex-col gap-1">
          <CardTitle>{client.name ?? C.noName}</CardTitle>
          <span
            className="text-sm text-(--color-text-soft) [font-variant-numeric:tabular-nums]"
            dir="ltr"
          >
            {formatIranMobile(client.phone)}
          </span>
        </div>

        <StatGrid className="mt-3">
          <Stat label={C.visits('')} value={faDigits(client.visits)} />
          <Stat
            label={C.lifetimeValue}
            value={formatToman(client.lifetimeValueRial)}
            tone="accent"
          />
          <Stat
            label={C.noShows('')}
            value={faDigits(client.noShows)}
            tone={client.noShows > 0 ? 'negative' : 'neutral'}
          />
        </StatGrid>

        <p className="mt-3 text-xs text-(--color-text-faint)">
          {client.lastVisitAt
            ? C.lastVisit(jalaliFullDate(tehranDateOf(new Date(client.lastVisitAt))))
            : C.neverVisited}
        </p>
      </Card>

      <Card>
        <CardTitle>{C.credibilityTitle}</CardTitle>
        <div className="flex flex-col gap-2">
          {/* The tier is named in words inside the tag, so it is never
              carried by the tone colour alone. */}
          <div>
            <Tag tone={TIER_TONE[client.credibilityTier]}>
              {strings.credibilityTier[client.credibilityTier]}
            </Tag>
          </div>
          <p className="text-sm text-(--color-text-soft)">
            {client.credibilityMinDepositBp > 0
              ? C.credibilityFloor(
                  faDigits(Math.round(client.credibilityMinDepositBp / 100)),
                )
              : C.credibilityNoFloor}
          </p>
          <p className="text-xs text-(--color-text-faint)">
            {C.credibilityNote}
          </p>
        </div>
      </Card>

      <Card>
        <CardTitle>{C.onRoster}</CardTitle>
        {client.onKnownClientRoster ? (
          <Callout tone="accent">{C.onRosterHint}</Callout>
        ) : (
          <p className="text-sm text-(--color-text-soft)">{C.notOnRoster}</p>
        )}
      </Card>

      <Card>
        <CardTitle>{C.historyTitle}</CardTitle>
        {client.history.length === 0 ? (
          <p className="text-sm text-(--color-text-faint)">{C.historyEmpty}</p>
        ) : (
          <>
            <ul className="flex flex-col divide-y divide-(--color-hair)">
              {client.history.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-baseline justify-between gap-3 py-2"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-(--color-text)">
                      {jalaliFullDate(tehranDateOf(new Date(entry.startTime)))}
                    </span>
                    <span className="text-xs text-(--color-text-faint) [font-variant-numeric:tabular-nums]">
                      {formatDuration(entry.totalDurationMin)}
                    </span>
                  </span>
                  <span className="flex flex-none flex-col items-end gap-1">
                    <span className="text-sm [font-variant-numeric:tabular-nums]">
                      {formatToman(entry.totalPriceRial)}
                    </span>
                    <Tag tone={entry.status === 'completed' ? 'positive' : 'neutral'}>
                      {strings.status[entry.status] ?? entry.status}
                    </Tag>
                  </span>
                </li>
              ))}
            </ul>
            {/* The server bounds this rather than paginating it, so say so —
                otherwise a provider counting rows concludes bookings are
                missing. */}
            <p className="mt-2 text-xs text-(--color-text-faint)">
              {C.historyBounded}
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
