import { afterEach, describe, expect, it, vi } from 'vitest';
import { purgeRuntimeCaches } from '@/pwa/purge';

const PRECACHE = 'workbox-precache-v2-https://providers.vaghty.com/';

function stubCaches(keys: string[]) {
  const deleted: string[] = [];
  vi.stubGlobal('caches', {
    keys: () => Promise.resolve(keys),
    delete: (key: string) => {
      deleted.push(key);
      return Promise.resolve(true);
    },
  });
  return deleted;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('purgeRuntimeCaches', () => {
  it('deletes our runtime caches', () => {
    const deleted = stubCaches(['vaghty-uploads-v1', 'vaghty-something-else']);
    return purgeRuntimeCaches().then(() => {
      expect(deleted.sort()).toEqual([
        'vaghty-something-else',
        'vaghty-uploads-v1',
      ]);
    });
  });

  it('keeps the Workbox precache', async () => {
    // The precache holds nothing but public build output. Deleting it on logout
    // would leave the next visitor with no offline shell until the worker next
    // updates, for no security benefit.
    const deleted = stubCaches([PRECACHE, 'vaghty-uploads-v1']);
    await purgeRuntimeCaches();
    expect(deleted).toEqual(['vaghty-uploads-v1']);
    expect(deleted).not.toContain(PRECACHE);
  });

  it('resolves rather than rejecting when storage is denied', async () => {
    // Safari private mode throws on storage access. Sign-out must not be
    // blocked by it — this is called fire-and-forget from signOut.
    vi.stubGlobal('caches', {
      keys: () => Promise.reject(new Error('denied')),
      delete: () => Promise.resolve(true),
    });
    await expect(purgeRuntimeCaches()).resolves.toBeUndefined();
  });

  it('does nothing where Cache Storage is unavailable', async () => {
    vi.stubGlobal('caches', undefined);
    await expect(purgeRuntimeCaches()).resolves.toBeUndefined();
  });
});
