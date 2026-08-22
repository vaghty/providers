import { useState } from 'react';
import { useSession } from '@/auth/session';
import { PhotosCard } from '@/features/profile/PhotosCard';
import { strings } from '@/lib/strings';
import type { ProviderPhoto } from '@/api/types';
import { Card } from '@/ui';

/**
 * The provider's public-facing profile.
 *
 * Today this is the photo gallery — the part that was entirely unreachable
 * from the panel while `PATCH /providers/me/photos/order` (B11) sat unused
 * since Day 3. The editable profile fields and the public preview are Phase
 * 10 (D8-T06) and land on this same route, so this is the first section of a
 * screen rather than a screen of its own.
 */
export function ProfilePage() {
  const { provider, reloadProvider } = useSession();
  // Local, so a reorder repaints under the thumb instead of after a refetch.
  // Seeded once; `PhotosCard` replaces it with the server's authoritative
  // list after every mutation, and rolls it back if one fails.
  const [photos, setPhotos] = useState<ProviderPhoto[]>(provider?.photos ?? []);

  if (!provider) return null;

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1>{strings.nav.profile}</h1>
        <p className="mt-1 text-sm text-(--color-text-soft)">
          {strings.profile.subtitle}
        </p>
      </header>

      <PhotosCard
        photos={photos}
        onChange={(next) => {
          setPhotos(next);
          // Keep the session's copy honest: the first photo flips
          // `profileComplete` for some providers, and the onboarding banner
          // reads that.
          void reloadProvider();
        }}
      />

      <Card>
        <p className="text-sm text-(--color-text-soft)">
          {strings.profile.editorComing}
        </p>
      </Card>
    </div>
  );
}
