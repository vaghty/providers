import { useState } from 'react';
import {
  listNotifications,
  markNotificationsRead,
} from '@/api/providers';
import { useFetch } from '@/lib/useFetch';
import { strings } from '@/lib/strings';
import { tehranDateTimeLabel } from '@/domain/time';
import { describeNotification } from '@/features/notifications/copy';
import { Button, Callout, Card, CardTitle, Tag } from '@/ui';
import type { Paginated, ProviderNotification } from '@/api/types';

const LIMIT = 30;

/**
 * What Vaghty has told this provider, and whether it arrived.
 *
 * ── THIS IS A DELIVERY LOG, NOT AN INBOX ─────────────────────────────────
 *
 * Every row is an SMS the platform sent. `status` is what the gateway did;
 * `readAt` is whether the provider has looked at the row here. They are
 * independent, and the pair is the entire value of the screen: a provider who
 * says "nobody told me about that booking" is looking for a `failed` row, and
 * until this screen existed there was nowhere in the product to find one.
 *
 * So a failed delivery is called out rather than tagged quietly, and the
 * callout says the useful thing — the information is intact here even though
 * the SMS never landed.
 *
 * ── MARKING READ IS A BUTTON, NOT A SIDE EFFECT OF SCROLLING ─────────────
 *
 * Auto-marking on view is the common pattern and it is wrong for a delivery
 * log: the unread state is the provider's own bookmark for "things I have not
 * dealt with", and having it cleared by scrolling past destroys the one piece
 * of state they control. `PATCH` with no `ids` marks everything, which is the
 * only bulk action worth having here.
 */
export function NotificationsPage() {
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);

  const { data, error, loading, refetch } = useFetch<
    Paginated<ProviderNotification>
  >(`notifications:${page}`, (signal) =>
    listNotifications({ page, limit: LIMIT }, signal),
  );

  const unread = data?.items.filter((item) => item.readAt === null).length ?? 0;

  async function markAll() {
    const result = await markNotificationsRead();
    // Zero is a normal answer — everything was already read — and saying
    // "marked 0" is not a failure message. The server's own DTO makes this
    // point; the UI is where it has to be honest about it.
    setNotice(
      result.marked === 0
        ? strings.notifications.markedNone
        : strings.notifications.marked(faDigits(result.marked)),
    );
    refetch();
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>{strings.notifications.title}</CardTitle>
        {unread > 0 && (
          <div className="flex items-center gap-3">
            <Tag tone="accent">
              {strings.notifications.unreadCount(faDigits(unread))}
            </Tag>
            <Button variant="secondary" size="sm" onClick={() => void markAll()}>
              {strings.notifications.markAllRead}
            </Button>
          </div>
        )}
      </div>

      {notice && (
        <p className="vg-callout vg-callout--accent" role="status">
          {notice}
        </p>
      )}

      {loading && <p className="vg-stat__meta">{strings.common.loading}</p>}

      {/* `Callout` already carries role="alert" on the negative tone. */}
      {error && <Callout tone="negative">{error}</Callout>}

      {data && data.items.length === 0 && (
        <p className="vg-stat__meta">{strings.notifications.empty}</p>
      )}

      <ul className="flex flex-col gap-2">
        {data?.items.map((notification) => {
          const { title, detail } = describeNotification(notification);
          const failed = notification.status === 'failed';
          return (
            <li
              key={notification.id}
              className="vg-surface vg-surface--pad flex flex-col gap-1"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="flex items-center gap-2 font-bold">
                  {title}
                  {/* Unread is a WORD as well as a colour. The standing rule
                      is that status is never communicated by colour alone,
                      and a dot beside a row is exactly that. */}
                  {notification.readAt === null && (
                    <Tag tone="accent">{strings.notifications.unread}</Tag>
                  )}
                </span>
                <span className="text-xs text-(--color-text-soft)">
                  {tehranDateTimeLabel(notification.createdAt)}
                </span>
              </div>

              {detail && (
                <p className="text-sm text-(--color-text-soft)">{detail}</p>
              )}

              {failed && (
                <Callout tone="negative">
                  {strings.notifications.deliveryFailed} —{' '}
                  {strings.notifications.deliveryFailedHint}
                </Callout>
              )}

              {notification.status === 'pending' && (
                <span className="text-xs text-(--color-text-faint)">
                  {strings.notifications.deliveryPending}
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {data && data.total > LIMIT && (
        <nav className="flex items-center justify-between gap-3 pt-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            {strings.common.previous}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={page * LIMIT >= data.total}
            onClick={() => setPage((p) => p + 1)}
          >
            {strings.common.next}
          </Button>
        </nav>
      )}
    </Card>
  );
}

function faDigits(n: number): string {
  return new Intl.NumberFormat('fa-IR').format(n);
}
