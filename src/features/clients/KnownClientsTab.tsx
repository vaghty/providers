import { useMemo, useState } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/States';
import { Skeleton } from '@/components/Skeleton';
import { useToast } from '@/components/Toast';
import { PlusIcon, TrashIcon, UsersIcon } from '@/components/icons';
import {
  addKnownClients,
  listKnownClients,
  removeKnownClient,
} from '@/api/attribution';
import { useFetch } from '@/lib/useFetch';
import { describeError, strings } from '@/lib/strings';
import { faDigits } from '@/domain/money';
import { tehranDateOf } from '@/domain/time';
import { jalaliFullDate } from '@/domain/time';
import {
  chunk,
  formatIranMobile,
  MAX_ROSTER_BATCH,
  parsePhoneList,
} from '@/domain/phone';
import type { KnownClient, Paginated } from '@/api/types';
import { Button, Callout, Card, Field, Input, Textarea } from '@/ui';

const PAGE_LIMIT = 100;

/**
 * The known-client roster — the screen that decides what a provider is billed.
 *
 * Three things on it are deliberate and should not be "simplified" away:
 *
 * 1. **The rule is stated before the input, not after the mistake.** A roster
 *    entry only exempts bookings made after it was registered. Discovering
 *    that from an invoice reads as the platform changing its terms.
 * 2. **The paste box is the primary input**, not a fallback. The realistic
 *    first action is a provider pasting the contact list they arrived with;
 *    typing 200 numbers one at a time is not a thing anyone will do, and a
 *    roster nobody populates bills exactly like no roster at all.
 * 3. **Counts are shown before sending.** Valid / duplicate / unreadable, from
 *    `parsePhoneList`, because the response has already collapsed duplicates
 *    and cannot explain where four of 200 lines went.
 */
export function KnownClientsTab() {
  const toast = useToast();
  const state = useFetch<Paginated<KnownClient>>(
    `providers/me/known-clients?limit=${PAGE_LIMIT}`,
    (signal) => listKnownClients({ limit: PAGE_LIMIT }, signal),
  );

  const [text, setText] = useState('');
  const [label, setLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<KnownClient | null>(null);
  const [removing, setRemoving] = useState(false);

  const parsed = useMemo(() => parsePhoneList(text), [text]);

  async function submit() {
    if (parsed.valid.length === 0) return;
    setSaving(true);
    try {
      // Batched at the server's own cap so a large paste is a sequence of
      // accepted requests rather than one 400 the provider has to interpret.
      let requested = 0;
      let added = 0;
      for (const batch of chunk(parsed.valid, MAX_ROSTER_BATCH)) {
        const result = await addKnownClients(
          batch.map((phone) => ({
            phone,
            ...(label.trim() === '' ? {} : { label: label.trim() }),
          })),
        );
        requested += result.requested;
        added += result.added;
      }
      toast.show(
        added === 0
          ? strings.roster.addedNone
          : strings.roster.added(faDigits(added), faDigits(requested)),
      );
      setText('');
      setLabel('');
      state.refetch();
    } catch (cause) {
      toast.show(describeError(cause), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function confirmRemove() {
    if (!pendingRemove) return;
    setRemoving(true);
    try {
      await removeKnownClient(pendingRemove.id);
      toast.show(strings.roster.removed);
      setPendingRemove(null);
      state.refetch();
    } catch (cause) {
      toast.show(describeError(cause), 'error');
    } finally {
      setRemoving(false);
    }
  }

  const roster = state.data?.items ?? [];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-(--color-text-soft)">
        {strings.roster.intro}
      </p>

      <Callout tone="accent" title={strings.roster.ruleTitle}>
        {strings.roster.rule}
      </Callout>

      <Card>
        <h2 className="text-base font-semibold">{strings.roster.addTitle}</h2>
        <p className="mt-1 text-sm text-(--color-text-soft)">
          {strings.roster.addHint}
        </p>

        <div className="mt-3 flex flex-col gap-3">
          <Field label={strings.roster.addTitle}>
            {(fieldProps) => (
              <Textarea
                {...fieldProps}
                rows={5}
                value={text}
                placeholder={strings.roster.addPlaceholder}
                onChange={(event) => setText(event.target.value)}
                // Latin-first so a pasted +98… list is not reordered on
                // screen, while the document stays RTL.
                dir="ltr"
              />
            )}
          </Field>

          <Field
            label={strings.roster.labelField}
            hint={strings.roster.labelHint}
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

          {text.trim() !== '' && (
            <ParseSummary
              valid={parsed.valid.length}
              duplicates={parsed.duplicates}
              invalid={parsed.invalid}
            />
          )}

          <div>
            <Button
              icon={<PlusIcon />}
              onClick={() => void submit()}
              busy={saving}
              disabled={parsed.valid.length === 0}
            >
              {strings.roster.addAction}
            </Button>
          </div>
        </div>
      </Card>

      <section className="flex flex-col gap-2">
        <header className="flex items-baseline justify-between gap-3">
          <h2 className="text-base font-semibold">
            {strings.roster.listTitle}
          </h2>
          {state.data && (
            <span className="text-sm text-(--color-text-soft)">
              {strings.roster.count(faDigits(state.data.total))}
            </span>
          )}
        </header>

        {state.loading && roster.length === 0 && (
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="vg-panel p-4">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="mt-2 h-4 w-24" />
              </div>
            ))}
          </div>
        )}

        {state.error && (
          <div className="vg-panel">
            <ErrorState
              title={strings.roster.listTitle}
              description={state.error}
              onRetry={state.refetch}
            />
          </div>
        )}

        {!state.loading && !state.error && roster.length === 0 && (
          <div className="vg-panel">
            <EmptyState
              icon={<UsersIcon />}
              title={strings.roster.empty}
              description={strings.roster.emptyHint}
            />
          </div>
        )}

        {roster.map((entry) => (
          <RosterRow
            key={entry.id}
            entry={entry}
            onRemove={() => setPendingRemove(entry)}
          />
        ))}
      </section>

      <ConfirmDialog
        open={pendingRemove !== null}
        title={strings.roster.removeTitle}
        description={
          pendingRemove
            ? strings.roster.removeBody(formatIranMobile(pendingRemove.phone))
            : ''
        }
        confirmLabel={strings.common.delete}
        destructive
        busy={removing}
        onConfirm={() => void confirmRemove()}
        onCancel={() => setPendingRemove(null)}
      />
    </div>
  );
}

function ParseSummary({
  valid,
  duplicates,
  invalid,
}: {
  valid: number;
  duplicates: number;
  invalid: string[];
}) {
  return (
    // `role="status"` so the counts are announced as they change while the
    // provider pastes, rather than being visible-only feedback.
    <div role="status" className="flex flex-col gap-2 text-sm">
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <span className="text-(--color-success)">
          {strings.roster.parsedValid(faDigits(valid))}
        </span>
        {duplicates > 0 && (
          <span className="text-(--color-text-soft)">
            {strings.roster.parsedDuplicates(faDigits(duplicates))}
          </span>
        )}
        {invalid.length > 0 && (
          <span className="text-(--color-danger)">
            {strings.roster.parsedInvalid(faDigits(invalid.length))}
          </span>
        )}
      </div>

      {invalid.length > 0 && (
        <details className="text-(--color-text-soft)">
          <summary className="cursor-pointer">
            {strings.roster.invalidListTitle}
          </summary>
          <ul className="mt-1 flex flex-col gap-0.5 ps-4">
            {invalid.slice(0, 20).map((line, index) => (
              <li key={`${line}-${index}`} className="list-disc" dir="auto">
                {line}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function RosterRow({
  entry,
  onRemove,
}: {
  entry: KnownClient;
  onRemove: () => void;
}) {
  return (
    <div className="vg-panel flex items-center gap-3 p-4">
      <div className="min-w-0 flex-1">
        <p className="font-medium [font-variant-numeric:tabular-nums]">
          {formatIranMobile(entry.phone)}
        </p>
        <p className="mt-0.5 truncate text-sm text-(--color-text-soft)">
          {entry.label ? `${entry.label} · ` : ''}
          {strings.roster.registeredAt(
            jalaliFullDate(tehranDateOf(new Date(entry.registeredAt))),
          )}
        </p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        icon={<TrashIcon />}
        aria-label={strings.common.delete}
        onClick={onRemove}
      />
    </div>
  );
}
