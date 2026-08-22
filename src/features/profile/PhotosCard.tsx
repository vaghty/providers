import { useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/States';
import { useToast } from '@/components/Toast';
import {
  ChevronEndIcon,
  ChevronStartIcon,
  ImageIcon,
  PlusIcon,
  TrashIcon,
} from '@/components/icons';
import { deletePhoto, reorderPhotos, uploadPhoto } from '@/api/providers';
import { describeError, strings } from '@/lib/strings';
import type { ProviderPhoto } from '@/api/types';
import { Button, Card, Tag } from '@/ui';

interface PhotosCardProps {
  photos: ProviderPhoto[];
  /** Called with the authoritative list after any change, so the session's
   *  copy of the provider does not drift from what the server holds. */
  onChange: (photos: ProviderPhoto[]) => void;
}

/**
 * Portfolio photos: upload, order, and choose the cover.
 *
 * ── WHY THE FIRST PHOTO MATTERS MORE THAN THE OTHERS ──────────────────────
 *
 * Index 0 is the cover — the single image that represents this salon in
 * search results, on the booking page hero, and in every shared link preview.
 * It is the highest-leverage image the provider owns and, until this screen
 * existed, it was whichever photo they happened to upload first. `PATCH
 * /providers/me/photos/order` (B11) has existed since Day 3 with no caller.
 *
 * ── WHY BUTTONS AND NOT HTML5 DRAG-AND-DROP ───────────────────────────────
 *
 * The plan says "drag-to-reorder". HTML5 drag-and-drop does not fire on
 * touch — no `dragstart`, no `drop` — and this panel is used on a phone
 * behind a counter. A drag implementation would therefore be a feature that
 * works only in the browser where it was demonstrated. Explicit move controls
 * work on touch, with a mouse, and from a keyboard, and they are announced;
 * a drag is none of those things. Pointer-events dragging on top of these
 * remains open as an enhancement, and is noted as such rather than skipped
 * silently.
 */
export function PhotosCard({ photos, onChange }: PhotosCardProps) {
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ProviderPhoto | null>(null);

  const ordered = [...photos].sort((a, b) => a.sortOrder - b.sortOrder);

  async function commitOrder(next: ProviderPhoto[]) {
    // Optimistic: the grid reorders under the thumb immediately, because a
    // move that waits for a round trip on shop wifi feels broken and invites
    // a second tap that moves it twice.
    const previous = photos;
    onChange(next);
    setBusy(true);
    try {
      onChange(await reorderPhotos(next.map((p) => p.id)));
    } catch (cause) {
      onChange(previous);
      toast.show(describeError(cause), 'error');
    } finally {
      setBusy(false);
    }
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= ordered.length) return;
    const next = [...ordered];
    const [moved] = next.splice(index, 1);
    if (moved) next.splice(target, 0, moved);
    void commitOrder(next);
  }

  function makeCover(index: number) {
    if (index === 0) return;
    const next = [...ordered];
    const [moved] = next.splice(index, 1);
    if (moved) next.unshift(moved);
    void commitOrder(next);
  }

  async function upload(file: File) {
    setBusy(true);
    try {
      const created = await uploadPhoto(file);
      onChange([...photos, created]);
      toast.show(strings.photos.uploaded);
    } catch (cause) {
      toast.show(describeError(cause), 'error');
    } finally {
      setBusy(false);
      // Cleared so re-picking the same file fires `change` again.
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      await deletePhoto(pendingDelete.id);
      onChange(photos.filter((p) => p.id !== pendingDelete.id));
      toast.show(strings.photos.deleted);
      setPendingDelete(null);
    } catch (cause) {
      toast.show(describeError(cause), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{strings.photos.title}</h2>
          <p className="mt-1 text-sm text-(--color-text-soft)">
            {strings.photos.coverHint}
          </p>
        </div>
        <Button
          size="sm"
          icon={<PlusIcon />}
          busy={busy}
          onClick={() => fileInput.current?.click()}
        >
          {strings.photos.add}
        </Button>
      </div>

      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />

      {ordered.length === 0 ? (
        <EmptyState
          icon={<ImageIcon />}
          title={strings.photos.empty}
          description={strings.photos.emptyHint}
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {ordered.map((photo, index) => (
            <li key={photo.id} className="flex flex-col gap-1">
              <div className="relative overflow-hidden rounded-(--radius-md) bg-(--color-surface-sunken)">
                <img
                  src={photo.url}
                  alt=""
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
                {index === 0 && (
                  // The cover is named, not merely first. Position alone does
                  // not tell a provider that this one image is the one
                  // everybody sees.
                  <span className="absolute start-1 top-1">
                    <Tag tone="accent">{strings.photos.cover}</Tag>
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-1">
                <div className="flex gap-0.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy || index === 0}
                    aria-label={strings.photos.moveEarlier(String(index + 1))}
                    onClick={() => move(index, -1)}
                    icon={<ChevronStartIcon />}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy || index === ordered.length - 1}
                    aria-label={strings.photos.moveLater(String(index + 1))}
                    onClick={() => move(index, 1)}
                    icon={<ChevronEndIcon />}
                  />
                </div>
                <div className="flex gap-0.5">
                  {index !== 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => makeCover(index)}
                    >
                      {strings.photos.makeCover}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    aria-label={strings.photos.remove}
                    onClick={() => setPendingDelete(photo)}
                    icon={<TrashIcon />}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title={strings.photos.removeTitle}
        description={
          ordered[0]?.id === pendingDelete?.id
            ? strings.photos.removeCoverBody
            : strings.photos.removeBody
        }
        confirmLabel={strings.common.delete}
        destructive
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </Card>
  );
}
