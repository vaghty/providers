import { useState } from 'react';
import { useToast } from '@/components/Toast';
import { updateMe } from '@/api/providers';
import { useSession } from '@/auth/session';
import { describeError, strings } from '@/lib/strings';
import { Button, Card, CardTitle, Field, Input, Select, Textarea } from '@/ui';
import type { Provider, UpdateProviderPayload } from '@/api/types';

const CATEGORIES = ['barber', 'tattoo_artist', 'makeup_artist', 'other'] as const;

const MAX_DISPLAY_NAME = 120;
const MAX_BIO = 2000;
const MAX_ADDRESS = 255;

/**
 * The four fields a provider can change about their public page (D8-T06).
 *
 * ── WHAT IS DELIBERATELY NOT HERE ─────────────────────────────────────────
 *
 * `username` — it has its own screen in Settings, and its own confirmation,
 * because it is the link a provider has already printed on a card and pasted
 * into an Instagram bio. `PATCH /providers/me` refuses it for the same
 * reason: a field that silently breaks every shared link does not belong in
 * a form the user tabs through.
 *
 * `phone` — the account IS the phone. Settings says so in words rather than
 * showing a disabled box, which reads as a bug.
 *
 * ── ONE SAVE, NOT FOUR ────────────────────────────────────────────────────
 *
 * Per-field autosave would send four PATCHes for one edit and leave the
 * profile in a state the provider never chose halfway through. The form
 * tracks what actually changed and sends only those keys — a PATCH with the
 * unchanged bio in it is a write that can lose a concurrent edit for no
 * reason.
 *
 * ── LENGTHS ARE THE SERVER'S ──────────────────────────────────────────────
 *
 * 120 / 2000 / 255 are `UpdateProviderDto`'s own `@MaxLength` values. Stated
 * here so the counter is honest rather than decorative; the server still
 * enforces them, and a mismatch shows up as a 400 the field explains.
 */
export function ProfileEditorCard() {
  const { provider, reloadProvider } = useSession();
  const toast = useToast();
  const [draft, setDraft] = useState(() => toDraft(provider));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!provider) return null;

  const changes = changedFields(provider, draft);
  const dirty = Object.keys(changes).length > 0;

  async function save(): Promise<void> {
    setSaving(true);
    setError(null);
    try {
      await updateMe(changes);
      // The session's copy backs the sidebar name and the public preview, so
      // it has to be re-read rather than patched locally in two places.
      await reloadProvider();
      toast.show(strings.profile.saved);
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardTitle>{strings.profile.editorTitle}</CardTitle>

      <div className="flex flex-col gap-3">
        <Field
          label={strings.profile.displayName}
          hint={strings.profile.displayNameHint}
        >
          {(props) => (
            <Input
              {...props}
              value={draft.displayName}
              maxLength={MAX_DISPLAY_NAME}
              onChange={(event) =>
                setDraft({ ...draft, displayName: event.target.value })
              }
            />
          )}
        </Field>

        <Field label={strings.profile.category}>
          {(props) => (
            <Select
              {...props}
              value={draft.category}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  category: event.target.value as Provider['category'],
                })
              }
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {strings.category[category]}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field label={strings.profile.bio} hint={strings.profile.bioHint}>
          {(props) => (
            <Textarea
              {...props}
              value={draft.bio}
              rows={4}
              maxLength={MAX_BIO}
              onChange={(event) =>
                setDraft({ ...draft, bio: event.target.value })
              }
            />
          )}
        </Field>

        <Field label={strings.profile.address} hint={strings.profile.addressHint}>
          {(props) => (
            <Input
              {...props}
              value={draft.address}
              maxLength={MAX_ADDRESS}
              onChange={(event) =>
                setDraft({ ...draft, address: event.target.value })
              }
            />
          )}
        </Field>

        {error && (
          <p className="text-sm text-(--color-danger)" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2">
          {dirty && (
            <Button
              variant="ghost"
              onClick={() => {
                setDraft(toDraft(provider));
                setError(null);
              }}
            >
              {strings.common.cancel}
            </Button>
          )}
          <Button onClick={() => void save()} disabled={!dirty || saving}>
            {saving ? strings.profile.saving : strings.profile.save}
          </Button>
        </div>
      </div>
    </Card>
  );
}

interface Draft {
  displayName: string;
  category: Provider['category'];
  bio: string;
  address: string;
}

/**
 * Null becomes an empty string on the way in, and an empty string becomes
 * null on the way out.
 *
 * A controlled input cannot hold `null` without React complaining and
 * switching the field to uncontrolled mid-edit, and «cleared the address»
 * has to reach the server as an actual clearing rather than the string `''`
 * sitting in a column that means «has an address».
 */
function toDraft(provider: Provider | null): Draft {
  return {
    displayName: provider?.displayName ?? '',
    category: provider?.category ?? 'other',
    bio: provider?.bio ?? '',
    address: provider?.address ?? '',
  };
}

/**
 * Only what the provider actually touched.
 *
 * Sending every field on every save means an edit to the name can overwrite
 * a bio changed on another device a second earlier — a lost update with no
 * conflict and no error, which is the worst shape a save can have.
 */
export function changedFields(
  provider: Provider,
  draft: Draft,
): UpdateProviderPayload {
  const payload: UpdateProviderPayload = {};
  const current = toDraft(provider);

  if (draft.displayName.trim() !== current.displayName) {
    payload.displayName = draft.displayName.trim();
  }
  if (draft.category !== current.category) {
    payload.category = draft.category;
  }
  if (draft.bio.trim() !== current.bio) {
    // An emptied box clears the column. `undefined` would mean «leave it», and
    // a provider who deleted their bio and saw it come back would reasonably
    // conclude the panel ignores them.
    payload.bio = draft.bio.trim() === '' ? null : draft.bio.trim();
  }
  if (draft.address.trim() !== current.address) {
    payload.address = draft.address.trim() === '' ? null : draft.address.trim();
  }
  return payload;
}
