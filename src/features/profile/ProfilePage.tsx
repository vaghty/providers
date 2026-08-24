import { useState } from 'react';
import { useSession } from '@/auth/session';
import { PhotosCard } from '@/features/profile/PhotosCard';
import { ProfileEditorCard } from '@/features/profile/ProfileEditorCard';
import { PublicPreviewCard } from '@/features/profile/PublicPreviewCard';
import { strings } from '@/lib/strings';
import type { ProviderPhoto } from '@/api/types';

/**
 * The provider's public-facing profile.
 *
 * Three sections, in the order a provider works through them: the fields they
 * write, the photos they upload, and then what the two produce — the page a
 * stranger actually sees.
 *
 * The preview is last and is not a mock-up: it re-fetches the public endpoint
 * unauthenticated, so it shows what is really being served rather than what
 * this app believes it saved. That distinction is the whole value of having
 * one — a preview rendered from local state can only ever agree with itself.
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

      <ProfileEditorCard />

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

      <PublicPreviewCard username={provider.username} />
    </div>
  );
}
