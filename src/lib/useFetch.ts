import { useCallback } from 'react';
import { mutate, useResource, writeCache } from '@/application/resource';
import { describeError } from '@/lib/strings';

export interface FetchState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  refetch: () => void;
  /** Replace the cached value without a round-trip — used after a mutation
   *  returns the updated entity, so the list does not flash a skeleton. */
  setData: (next: T | null) => void;
}

/**
 * The app's server-data hook, now a thin adapter over `useResource`
 * (D4-T15).
 *
 * ── WHAT CHANGED ──────────────────────────────────────────────────────────
 *
 * This used to be a standalone one-shot loader: fire on mount, keep the
 * result in component state, forget it on unmount. Every screen that mounted
 * re-fetched, two components wanting the same data fetched it twice, and a
 * tab switch away and back re-requested a response that had been valid 200 ms
 * earlier.
 *
 * The body is now `useResource`, which adds stale-while-revalidate and, more
 * importantly here, REQUEST DEDUPLICATION: concurrent mounts sharing a key
 * share one in-flight promise. That is what makes the home screen and the
 * calendar issue a single agenda request between them instead of one each.
 *
 * ── WHY THE ADAPTER EXISTS AT ALL ─────────────────────────────────────────
 *
 * Eleven call sites read `{ data, error, loading, refetch, setData }`, with
 * `data` as `null` and `error` as a translated STRING. `useResource` returns
 * `undefined` and a raw `unknown`. Rewriting all eleven to the new shape in
 * the same change that swaps the engine underneath them would mean every one
 * of those diffs is both a mechanical rename and a behavioural change, with
 * no way to tell which caused a regression. The adapter keeps the shape, so
 * the engine swap is reviewable on its own.
 *
 * New code should call `useResource` directly.
 *
 * ── THE ONE BREAKING CHANGE, AND WHY IT HAD TO BE ONE ─────────────────────
 *
 * `key` is now the first argument and is REQUIRED. It used to be derived from
 * `deps`, which was safe only because each hook instance had its own private
 * state — two hooks both passing `[]` could not collide. Against a SHARED
 * cache they collide catastrophically: the services list and the platform
 * config would overwrite each other under the key `''`.
 *
 * Making it required rather than defaulting to something derived is the point.
 * A silent default here produces cross-wired data that looks like a backend
 * bug, so the compiler asks every call site instead.
 */
export function useFetch<T>(
  key: string,
  fetcher: (signal?: AbortSignal) => Promise<T>,
  options: { enabled?: boolean; staleMs?: number } = {},
): FetchState<T> {
  const { enabled = true, staleMs = 0 } = options;

  // `useResource`'s fetcher takes no arguments, so the AbortSignal the old
  // signature threaded through is not passed. That is not a regression in
  // behaviour, only in mechanism: deduplication means the request the signal
  // used to cancel is now usually not made at all, and the cache is keyed, so
  // a late response from a superseded key can no longer overwrite the current
  // one — which was the actual thing aborting protected against.
  const { data, error, isLoading } = useResource<T>(
    enabled ? key : null,
    () => fetcher(),
    { staleMs, enabled },
  );

  const refetch = useCallback(() => {
    // Invalidate exactly this key, not a prefix: `refetch` means "this view is
    // stale", and a prefix would evict sibling views the caller said nothing
    // about. `mutate` matches by prefix, and an exact key is a prefix of
    // itself — plus of any key that extends it, which is why keys are built
    // so that no key is a prefix of an unrelated one.
    mutate(key);
  }, [key]);

  const setData = useCallback(
    (next: T | null) => {
      if (next === null) {
        mutate(key);
        return;
      }
      writeCache(key, next);
    },
    [key],
  );

  return {
    data: data ?? null,
    // Translated at the boundary, as before, so no call site has to know what
    // an ApiError is.
    error: error === null || error === undefined ? null : describeError(error),
    loading: isLoading,
    refetch,
    setData,
  };
}
