function required(key: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const API_BASE_URL = required(
  'VITE_API_BASE_URL',
  import.meta.env.VITE_API_BASE_URL,
);

export const UPLOADS_BASE_URL = required(
  'VITE_UPLOADS_BASE_URL',
  import.meta.env.VITE_UPLOADS_BASE_URL,
);

/** Origin of the public booking app — used to render a provider's public
 *  link (vaghty.com/{username}) and its preview. */
export const CLIENTS_BASE_URL = required(
  'VITE_CLIENTS_BASE_URL',
  import.meta.env.VITE_CLIENTS_BASE_URL,
);

/**
 * The booking host without its scheme, for display beside a username.
 *
 * Three places used to hardcode the string `vaghty.com/` in a hint or a
 * confirmation dialog while building the REAL link from CLIENTS_BASE_URL. That
 * was invisible for as long as the two agreed. They stopped agreeing on
 * 2026-08-24, when the booking app moved to online.vaghty.com and the apex
 * became the marketing site: the dialog would have told a provider their
 * address was changing from one vaghty.com/x to another, while the link they
 * actually copy pointed somewhere else entirely.
 *
 * Deriving it means the display and the link cannot drift again.
 */
export const CLIENTS_HOST = CLIENTS_BASE_URL.replace(/^https?:\/\//, '');

/**
 * Resolves a stored asset path to a URL the browser can fetch.
 *
 * ── WHY THIS IS NOT JUST STRING CONCATENATION ─────────────────────────────
 *
 * It used to be. `UPLOADS_BASE_URL + photo.url` was correct while the storage
 * driver was `local`, which returned relative paths like `/uploads/abc.jpg`.
 *
 * The Day-3 flip to MinIO changed that: `MinioStorage.save` returns an
 * **absolute** URL on the object-store origin, so the concatenation produced
 * `http://localhost:3000http://localhost:9000/vaghty-public/…` and every
 * provider photo in both apps rendered as a broken image. Nothing failed
 * loudly — a broken `<img>` is a silent 404 and an alt string.
 *
 * Handling both shapes here rather than at eleven call sites also means the
 * eventual move to a CDN hostname, or to presigned URLs for private objects,
 * is one edit. The check is deliberately protocol-based rather than a
 * `startsWith('/')` test, so a protocol-relative `//cdn.example/…` is left
 * alone too.
 */
export function assetUrl(storedUrl: string): string {
  if (/^(https?:)?\/\//i.test(storedUrl)) return storedUrl;
  return `${UPLOADS_BASE_URL}${storedUrl}`;
}
