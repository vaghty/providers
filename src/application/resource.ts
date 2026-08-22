/**
 * In-memory SWR + request-dedupe store (D3-T14).
 *
 * Three exports: `useResource` (React hook), `mutate`, `prefetch`.
 *
 * WHY THIS EXISTS AND WHAT IT REPLACES
 * -------------------------------------
 * `useFetch` is a one-shot loader: it fires on mount, returns
 * `{ data, error, loading }`, and has no memory across mounts. That is fine
 * for a form that loads once, but it means a tab switch away and back
 * re-fetches an endpoint whose response was valid 200 ms ago.
 *
 * `useResource` adds two things on top:
 * 1. **Stale-while-revalidate.** A cached response is returned immediately
 *    (avoiding a skeleton flash), then a background revalidation fires if
 *    the entry is older than `staleMs`. Setting `staleMs: 0` (the default
 *    for availability) means "always revalidate".
 * 2. **Request deduplication.** Concurrent mounts with the same key share
 *    one in-flight promise.
 *
 * IN-MEMORY ONLY, PERMANENTLY
 * ---------------------------
 * Both service workers are `NetworkOnly` cross-origin deliberately, and
 * providers additionally purges runtime caches on sign-out. A stale "free"
 * slot means a client pays for an appointment that is already taken; a
 * provider's client list must not survive a logout on a resold handset.
 * A module-level Map dies with the tab and violates neither rule.
 */
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

// -- Cache internals ----------------------------------------------------------

interface CacheEntry<T = unknown> {
  data: T;
  error: null;
  fetchedAt: number;
}

interface CacheError {
  data: undefined;
  error: unknown;
  fetchedAt: number;
}

type Entry<T = unknown> = CacheEntry<T> | CacheError;

const cache = new Map<string, Entry>();

/**
 * In-flight promises keyed by cache key. A second caller arriving while a
 * request is in progress gets the same promise rather than firing a
 * duplicate fetch. The entry is removed the moment the promise settles.
 */
const inflight = new Map<string, Promise<unknown>>();

// -- Subscription bus (for useSyncExternalStore) ------------------------------

type Listener = () => void;
const listeners = new Set<Listener>();

function subscribe(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function notify(): void {
  for (const fn of listeners) fn();
}

// -- Core fetch-or-reuse ------------------------------------------------------

function doFetch<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key);
  if (existing) return existing as Promise<T>;

  const promise = fetcher()
    .then((data) => {
      cache.set(key, { data, error: null, fetchedAt: Date.now() });
      notify();
      return data;
    })
    .catch((err: unknown) => {
      cache.set(key, { data: undefined, error: err, fetchedAt: Date.now() });
      notify();
      throw err;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}

// -- Public API ---------------------------------------------------------------

export interface ResourceResult<T> {
  /** The most recent successful data, or `undefined` if nothing has loaded. */
  data: T | undefined;
  /** The error from the last failed fetch, or `null`. */
  error: unknown;
  /** True only on the very first load when no stale data exists. */
  isLoading: boolean;
  /** True while a background revalidation is in progress. */
  isValidating: boolean;
}

export interface ResourceOptions {
  /**
   * Milliseconds before a cached response is considered stale and triggers
   * a background revalidation. Defaults to `0` (always revalidate -- correct
   * for availability where a 20 s poll is the contract).
   *
   * Set to `Infinity` to cache forever within the tab's lifetime.
   */
  staleMs?: number;
  /** When false, no fetch fires and the last cached value is preserved. */
  enabled?: boolean;
}

/**
 * React hook -- the SWR + dedupe entry point.
 *
 * ```ts
 * const { data, error, isLoading } = useResource(
 *   `/public/providers/${username}/slots?date=${date}`,
 *   () => fetchSlots(username, date),
 *   { staleMs: 0 },
 * );
 * ```
 */
export function useResource<T>(
  key: string | null,
  fetcher: () => Promise<T>,
  options: ResourceOptions = {},
): ResourceResult<T> {
  const { staleMs = 0, enabled = true } = options;

  // Ref-stable fetcher, so passing an inline arrow (which every call site
  // does) does not retrigger the effect on every render.
  //
  // Written in an effect rather than during render: a ref mutated in the
  // render body is not safe under concurrent rendering, where a render can be
  // thrown away — the ref would keep a fetcher from an attempt that never
  // committed. The effect runs after commit, so it only ever records a
  // fetcher that is actually on screen.
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const getSnapshot = useCallback((): Entry<T> | undefined => {
    if (!key) return undefined;
    return cache.get(key) as Entry<T> | undefined;
  }, [key]);

  const entry = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    if (!key || !enabled) return;

    const cached = cache.get(key);
    const isFresh =
      cached &&
      cached.error === null &&
      staleMs !== 0 &&
      Date.now() - cached.fetchedAt < staleMs;

    if (isFresh) return;

    doFetch(key, () => fetcherRef.current()).catch(() => {
      // Error is already stored in the cache entry by doFetch.
    });
  }, [key, enabled, staleMs]);

  const data = entry && entry.error === null ? (entry.data as T) : undefined;
  const error = entry?.error ?? null;
  const isLoading = enabled && key !== null && data === undefined && error === null;
  const isValidating = inflight.has(key ?? '');

  return { data, error, isLoading, isValidating };
}

/**
 * Invalidate every cache entry whose key starts with `keyPrefix`, so the
 * next `useResource` mount for any of them triggers a fresh fetch.
 *
 * ```ts
 * // After a booking is confirmed, invalidate all slot data:
 * mutate('/public/providers/sara/slots');
 * ```
 */
export function mutate(keyPrefix: string): void {
  let changed = false;
  for (const k of cache.keys()) {
    if (k.startsWith(keyPrefix)) {
      cache.delete(k);
      changed = true;
    }
  }
  if (changed) notify();
}

/**
 * Write a value into the cache directly, without a fetch.
 *
 * For the case where a mutation's own response IS the new state — `PATCH
 * /services/:id` returns the updated service, so re-fetching the list to
 * learn what we were just told is a round trip that buys nothing and shows a
 * skeleton while it happens.
 *
 * Deliberately narrower than SWR's `mutate(key, data)`: it takes no optimistic
 * flag and performs no revalidation, because both of those need a rollback
 * story and this app has no screen that needs one. When something does, it
 * should get the full treatment rather than an option bolted on here.
 *
 * Note the contrast with `mutate(prefix)` above, which INVALIDATES. Use this
 * when you know the new value; use that when you only know the old one is
 * wrong.
 */
export function writeCache<T>(key: string, data: T): void {
  cache.set(key, { data, error: null, fetchedAt: Date.now() });
  notify();
}

/**
 * Populate the cache ahead of navigation so `useResource` at the target
 * finds data immediately. Safe to call from an event handler or an effect.
 *
 * ```ts
 * onPointerEnter={() => prefetch(`/providers/${id}`, () => fetchProfile(id))}
 * ```
 */
export function prefetch<T>(key: string, fetcher: () => Promise<T>): void {
  if (cache.has(key)) return;
  void doFetch(key, fetcher);
}

// -- Test-only reset ----------------------------------------------------------

/** @internal -- clears all state between test cases. Never call in production. */
export function __resetForTest(): void {
  cache.clear();
  inflight.clear();
  listeners.clear();
}