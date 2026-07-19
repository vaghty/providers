/**
 * Paths the service worker must NOT answer with the cached app shell.
 *
 * Kept in `src/` so it can be unit-tested (`denylist.test.ts`). The list contains
 * real files that nginx serves directly, and nothing else — it is never a place
 * to exclude application routes. Every dashboard route (`/calendar`, `/bookings`,
 * `/bookings/:id`, …) must fall through to `index.html`, exactly as nginx's
 * `try_files` does, or deep links break offline.
 */
export const NAVIGATE_FALLBACK_DENYLIST: RegExp[] = [
  /^\/assets\//,
  /^\/fonts\//,
  /^\/icons\//,
  /^\/sw\.js$/,
  /^\/workbox-[^/]+\.js$/,
  /^\/manifest\.webmanifest$/,
  /^\/favicon\.(?:svg|ico)$/,
  /^\/favicon-\d+\.png$/,
  /^\/\.well-known\//,
];

/** Exported for the test; mirrors how Workbox evaluates the denylist. */
export function isDenied(pathname: string): boolean {
  return NAVIGATE_FALLBACK_DENYLIST.some((pattern) => pattern.test(pathname));
}
