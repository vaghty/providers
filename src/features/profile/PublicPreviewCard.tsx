import { useResource } from '@/application/resource';
import { getPublicProfile } from '@/api/providers';
import { formatToman } from '@/domain/money';
import { CLIENTS_BASE_URL } from '@/lib/env';
import { describeError, strings } from '@/lib/strings';
import { Button, Card, CardTitle, Tag } from '@/ui';
import type { PublicProvider } from '@/api/types';

const FA = new Intl.NumberFormat('fa-IR');

/**
 * The provider's own page, fetched the way a stranger fetches it (D8-T06).
 *
 * ── WHY IT IS A REQUEST AND NOT A RENDER OF LOCAL STATE ───────────────────
 *
 * A preview built from the session's provider object can only ever agree with
 * itself: it would show a bio the save silently rejected, a photo that failed
 * to upload, and a service the provider deactivated last week. This calls
 * `GET /public/providers/:username` with no Authorization header, so what it
 * shows is what is actually being served — including nothing at all, if the
 * profile is not yet visible.
 *
 * It is also the cheapest guard against a leak. That endpoint deliberately
 * omits phone, status and subscription; rendering exactly its response means
 * a field that should never be public shows up here first, in front of the
 * person whose data it is.
 *
 * ── WHAT «EMPTY» MEANS HERE ───────────────────────────────────────────────
 *
 * Every section states its own absence rather than collapsing. «هنوز خدمتی
 * ثبت نشده» is actionable; a section that simply is not there reads as a bug
 * in the panel, and the whole point of the preview is to make missing things
 * visible.
 */
export function PublicPreviewCard({ username }: { username: string }) {
  const { data, error, isLoading, isValidating } = useResource<PublicProvider>(
    `public:provider:${username}`,
    () => getPublicProfile(username),
  );

  const publicUrl = `${CLIENTS_BASE_URL}/${username}`;

  return (
    <Card>
      <CardTitle>{strings.profile.previewTitle}</CardTitle>
      <p className="text-sm text-(--color-text-soft)">
        {strings.profile.previewHint}
      </p>

      {isLoading && (
        <p className="text-sm text-(--color-text-soft)" aria-busy="true">
          {strings.common.loading}
        </p>
      )}

      {Boolean(error) && !isLoading && (
        <p className="text-sm text-(--color-danger)" role="alert">
          {describeError(error)}
        </p>
      )}

      {data && (
        <div className="flex flex-col gap-3" aria-busy={isValidating}>
          <header className="flex flex-wrap items-baseline gap-2">
            <h3 className="text-lg font-bold">{data.displayName}</h3>
            <Tag>{strings.category[data.category]}</Tag>
            {/* Null average, no stars. A business with no reviews is not a
                zero-star business, and the server sends null rather than 0
                precisely so nothing renders it as one. */}
            {data.ratingAverage !== null && (
              <span className="text-sm text-(--color-text-soft)">
                {strings.profile.rating(
                  FA.format(data.ratingAverage),
                  FA.format(data.ratingCount),
                )}
              </span>
            )}
          </header>

          <p className="text-sm" dir="auto">
            {data.bio ?? (
              <span className="text-(--color-text-faint)">
                {strings.profile.previewNoBio}
              </span>
            )}
          </p>

          <p className="text-sm" dir="auto">
            {data.address ?? (
              <span className="text-(--color-text-faint)">
                {strings.profile.previewNoAddress}
              </span>
            )}
          </p>

          {data.photos.length === 0 ? (
            <p className="text-sm text-(--color-text-faint)">
              {strings.profile.previewNoPhotos}
            </p>
          ) : (
            <p className="text-sm text-(--color-text-soft)">
              {strings.photos.title} — {FA.format(data.photos.length)}
            </p>
          )}

          {data.services.length === 0 ? (
            <p className="text-sm text-(--color-text-faint)">
              {strings.profile.previewNoServices}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.services.map((service) => (
                <li
                  key={service.id}
                  className="vg-panel flex flex-wrap items-baseline justify-between gap-2 p-2"
                >
                  <span className="font-bold">{service.name}</span>
                  <span className="vg-num text-sm">
                    {formatToman(service.priceRial)}
                  </span>
                  <span className="text-xs text-(--color-text-soft)">
                    {/* The service's OWN floor, which is the number the public
                        page may advertise. The amount actually charged can be
                        higher — the platform minimum and the client's
                        credibility both raise it — and only /quote knows it. */}
                    {strings.profile.fromPrice(
                      `${FA.format(service.depositFloorBp / 100)}٪`,
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <Button
          variant="ghost"
          onClick={() => window.open(publicUrl, '_blank', 'noopener')}
        >
          {strings.profile.previewOpen}
        </Button>
      </div>
    </Card>
  );
}
