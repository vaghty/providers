import { useState } from 'react';
import { Button } from '@/components/Button';
import { Card, CardTitle } from '@/components/Card';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Skeleton } from '@/components/Skeleton';
import { useToast } from '@/components/Toast';
import { CalendarIcon, CopyIcon, InfoIcon } from '@/components/icons';
import {
  getCalendarFeed,
  regenerateCalendarFeed,
  revokeCalendarFeed,
} from '@/api/providers';
import { useFetch } from '@/lib/useFetch';
import { describeError, strings } from '@/lib/strings';
import type { CalendarFeed } from '@/api/types';

const t = strings.calendar;

/**
 * Calendar subscription management.
 *
 * The copy here does real work: refresh latency is set by the provider's own
 * calendar client (Apple honours our hint, Google refreshes on its own 8–24h
 * schedule), and a provider who expects instant sync will read that lag as a
 * bug in Vaghty. Saying so plainly — and pointing at SMS as the channel to
 * actually rely on for reminders — is cheaper than the support conversation.
 */
export function CalendarSyncCard() {
  const toast = useToast();
  const state = useFetch<CalendarFeed>((signal) => getCalendarFeed(signal));
  const [busy, setBusy] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [confirmDisable, setConfirmDisable] = useState(false);

  const feed = state.data;

  async function enableOrRotate() {
    setBusy(true);
    try {
      const next = await regenerateCalendarFeed();
      state.setData(next);
      setConfirmRotate(false);
      toast.show('نشانی تقویم آماده شد.');
    } catch (cause) {
      toast.show(describeError(cause), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    try {
      await revokeCalendarFeed();
      state.setData({ enabled: false, url: null, webcalUrl: null });
      setConfirmDisable(false);
      toast.show('همگام‌سازی غیرفعال شد.');
    } catch (cause) {
      toast.show(describeError(cause), 'error');
    } finally {
      setBusy(false);
    }
  }

  function copy(url: string) {
    navigator.clipboard
      .writeText(url)
      .then(() => toast.show(strings.common.copied))
      .catch(() => toast.show('کپی نشد.', 'error'));
  }

  return (
    <Card>
      <CardTitle>{t.title}</CardTitle>
      <p className="text-sm text-(--color-text-soft)">{t.body}</p>

      {state.loading && <Skeleton className="mt-3 h-10 w-full" />}

      {!state.loading && feed && !feed.enabled && (
        <Button
          className="mt-3"
          icon={<CalendarIcon />}
          loading={busy}
          onClick={() => void enableOrRotate()}
        >
          {t.enable}
        </Button>
      )}

      {feed?.enabled && feed.url && feed.webcalUrl && (
        <div className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-(--color-text-soft)">
              {t.urlLabel}
            </span>
            <div className="flex items-center gap-2 rounded-(--radius-md) bg-(--color-surface-sunken) px-3 py-2.5">
              <code
                dir="ltr"
                className="min-w-0 flex-1 truncate text-xs"
                title={feed.url}
              >
                {feed.url}
              </code>
              <Button
                size="sm"
                variant="ghost"
                icon={<CopyIcon />}
                onClick={() => copy(feed.url ?? '')}
              >
                {strings.common.copy}
              </Button>
            </div>
            <p className="text-xs text-(--color-held)">{t.secretWarning}</p>
          </div>

          {/* An anchor, not a fetch: the OS has to handle the webcal:// scheme
              for the calendar app to offer a subscription. */}
          <a
            href={feed.webcalUrl}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-(--radius-md) bg-(--color-accent) px-4 text-sm font-bold text-(--color-accent-ink)"
          >
            <CalendarIcon />
            {t.subscribe}
          </a>

          <details className="rounded-(--radius-md) bg-(--color-surface-sunken) px-3.5 py-3">
            <summary className="cursor-pointer text-sm font-bold">
              {t.howTitle}
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-(--color-text-soft)">
              {t.howIos}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-(--color-text-soft)">
              {t.howAndroid}
            </p>
          </details>

          <div className="flex items-start gap-2 rounded-(--radius-md) bg-(--color-held-bg) px-3.5 py-3">
            <span className="mt-0.5 shrink-0 text-(--color-held)">
              <InfoIcon />
            </span>
            <div>
              <p className="text-xs font-bold text-(--color-held)">
                {t.latencyTitle}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-(--color-text-soft)">
                {t.latencyBody}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setConfirmRotate(true)}
            >
              {t.rotate}
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => setConfirmDisable(true)}
            >
              {t.disable}
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmRotate}
        title={t.rotateTitle}
        description={t.rotateBody}
        confirmLabel={t.rotate}
        destructive
        loading={busy}
        onConfirm={() => void enableOrRotate()}
        onCancel={() => setConfirmRotate(false)}
      />

      <ConfirmDialog
        open={confirmDisable}
        title={t.disableTitle}
        description={t.disableBody}
        confirmLabel={t.disable}
        destructive
        loading={busy}
        onConfirm={() => void disable()}
        onCancel={() => setConfirmDisable(false)}
      />
    </Card>
  );
}
