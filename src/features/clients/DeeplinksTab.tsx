import { useState } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/States';
import { Skeleton } from '@/components/Skeleton';
import { useToast } from '@/components/Toast';
import { CopyIcon, PlusIcon, TrashIcon, ListIcon } from '@/components/icons';
import {
  createDeeplink,
  listDeeplinks,
  revokeDeeplink,
} from '@/api/attribution';
import { useFetch } from '@/lib/useFetch';
import { describeError, strings } from '@/lib/strings';
import { faDigits } from '@/domain/money';
import type { Deeplink } from '@/api/types';
import { Button, Card, Field, Input, Tag } from '@/ui';

/**
 * Personal booking links — the second way a provider proves they brought the
 * client themselves, and the only one that works for someone whose phone
 * number the provider does not have yet.
 *
 * The roster answers "this is my existing client". A link answers "this
 * booking came from my own Instagram bio", which is the more common case for
 * a new client the provider found. Both routes to 0% commission, and a
 * provider needs both.
 */
export function DeeplinksTab() {
  const toast = useToast();
  const state = useFetch<Deeplink[]>('providers/me/deeplinks', (signal) =>
    listDeeplinks(signal),
  );

  const [label, setLabel] = useState('');
  const [creating, setCreating] = useState(false);
  const [pendingRevoke, setPendingRevoke] = useState<Deeplink | null>(null);
  const [revoking, setRevoking] = useState(false);

  async function create() {
    setCreating(true);
    try {
      await createDeeplink(label.trim() === '' ? undefined : label.trim());
      toast.show(strings.roster.linkCreated);
      setLabel('');
      state.refetch();
    } catch (cause) {
      toast.show(describeError(cause), 'error');
    } finally {
      setCreating(false);
    }
  }

  async function confirmRevoke() {
    if (!pendingRevoke) return;
    setRevoking(true);
    try {
      await revokeDeeplink(pendingRevoke.id);
      toast.show(strings.roster.revoked);
      setPendingRevoke(null);
      state.refetch();
    } catch (cause) {
      toast.show(describeError(cause), 'error');
    } finally {
      setRevoking(false);
    }
  }

  async function copy(link: Deeplink) {
    try {
      await navigator.clipboard.writeText(link.url);
      toast.show(strings.common.copied);
    } catch {
      // Clipboard access is denied outright in some in-app browsers, which is
      // where these links are most likely to be opened. Failing silently
      // would look like the button does nothing.
      toast.show(link.url);
    }
  }

  const links = state.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-(--color-text-soft)">
        {strings.roster.linksIntro}
      </p>

      <Card>
        <h2 className="text-base font-semibold">
          {strings.roster.linkCreate}
        </h2>
        <div className="mt-3 flex flex-col gap-3">
          <Field
            label={strings.roster.linkLabelField}
            hint={strings.roster.linkLabelHint}
          >
            {(fieldProps) => (
              <Input
                {...fieldProps}
                value={label}
                maxLength={120}
                onChange={(event) => setLabel(event.target.value)}
              />
            )}
          </Field>
          <div>
            <Button icon={<PlusIcon />} onClick={() => void create()} busy={creating}>
              {strings.roster.linkCreate}
            </Button>
          </div>
        </div>
      </Card>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold">{strings.roster.linksTitle}</h2>

        {state.loading && links.length === 0 && (
          <div className="flex flex-col gap-2">
            {[0, 1].map((i) => (
              <div key={i} className="vg-panel p-4">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="mt-2 h-4 w-24" />
              </div>
            ))}
          </div>
        )}

        {state.error && (
          <div className="vg-panel">
            <ErrorState
              title={strings.roster.linksTitle}
              description={state.error}
              onRetry={state.refetch}
            />
          </div>
        )}

        {!state.loading && !state.error && links.length === 0 && (
          <div className="vg-panel">
            <EmptyState
              icon={<ListIcon />}
              title={strings.roster.linksEmpty}
              description={strings.roster.linksEmptyHint}
            />
          </div>
        )}

        {links.map((link) => (
          <LinkRow
            key={link.id}
            link={link}
            onCopy={() => void copy(link)}
            onRevoke={() => setPendingRevoke(link)}
          />
        ))}
      </section>

      <ConfirmDialog
        open={pendingRevoke !== null}
        title={strings.roster.revokeTitle}
        description={strings.roster.revokeBody}
        confirmLabel={strings.roster.revokeAction}
        destructive
        busy={revoking}
        onConfirm={() => void confirmRevoke()}
        onCancel={() => setPendingRevoke(null)}
      />
    </div>
  );
}

function LinkRow({
  link,
  onCopy,
  onRevoke,
}: {
  link: Deeplink;
  onCopy: () => void;
  onRevoke: () => void;
}) {
  const revoked = link.revokedAt !== null;

  return (
    <div className="vg-panel flex flex-col gap-2 p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-medium">
            {link.label ?? strings.roster.linkCreate}
            {/* Revoked state is a labelled tag, never a colour change alone. */}
            {revoked && <Tag tone="neutral">{strings.roster.linkRevoked}</Tag>}
          </p>
          <p className="mt-0.5 text-sm text-(--color-text-soft)">
            {strings.roster.linkClicks(faDigits(link.clickCount))}
          </p>
        </div>
        {!revoked && (
          <Button
            variant="ghost"
            size="sm"
            icon={<TrashIcon />}
            aria-label={strings.roster.revokeAction}
            onClick={onRevoke}
          />
        )}
      </div>

      <div className="flex items-center gap-2">
        <code
          dir="ltr"
          className="min-w-0 flex-1 truncate rounded-(--radius-sm) bg-(--color-surface-sunken) px-2 py-1 text-xs text-(--color-text-soft)"
        >
          {link.url}
        </code>
        <Button
          variant="ghost"
          size="sm"
          icon={<CopyIcon />}
          aria-label={strings.common.copy}
          onClick={onCopy}
          disabled={revoked}
        />
      </div>
    </div>
  );
}
