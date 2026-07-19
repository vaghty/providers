/**
 * Clears runtime caches on sign-out.
 *
 * Defence in depth, not the primary control. The primary control is in
 * `vite.config.ts`: the service worker's only runtime rule is `NetworkOnly` for
 * everything cross-origin, so no API response — no client name, no phone
 * number, no earnings figure — is ever written to Cache Storage in the first
 * place. This exists so that if that ever changes, or a stale cache survives
 * from an older deploy, signing out still takes it with it.
 *
 * Cache Storage is unencrypted on disk and outlives a logout unless explicitly
 * deleted, which on a shared or resold handset is the case that matters.
 */

/**
 * Only our own runtime caches. Workbox names its precache
 * `workbox-precache-v2-https://providers.vaghty.com/`, which deliberately does
 * not match: it holds nothing but the public build output, and deleting it would
 * leave the next visitor with no offline shell until the worker next updates.
 */
const RUNTIME_CACHE_PREFIX = 'vaghty-';

export async function purgeRuntimeCaches(): Promise<void> {
  if (!('caches' in globalThis)) return;
  try {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith(RUNTIME_CACHE_PREFIX))
        .map((key) => caches.delete(key)),
    );
  } catch {
    // Storage denied or private mode — in which case nothing was written either.
  }
}
