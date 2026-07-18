import { useCallback, useEffect, useRef, useState } from 'react';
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
 * The one server-data shape in this app. No query library: a hook returning
 * `{ data, error, loading, refetch }` covers every screen here, and the
 * dependency policy in docs/roadmap.md §2 rules out the alternative.
 *
 * `deps` is the cache key — change it and the request re-fires. Deps must be
 * primitives; they are joined into a request key.
 */
export function useFetch<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: readonly unknown[] = [],
  options: { enabled?: boolean } = {},
): FetchState<T> {
  const enabled = options.enabled ?? true;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  // Identifies the request the current render wants. Comparing it against the
  // last settled key derives `loading` without ever setting state from the
  // effect body — and flips to loading on the same render the deps change,
  // rather than one render later.
  const key = `${nonce}|${deps.map((dep) => String(dep)).join('|')}`;
  const [settledKey, setSettledKey] = useState<string | null>(null);

  // Held in a ref so a caller passing an inline arrow does not retrigger the
  // request every render. Assigned from an effect declared *before* the
  // fetching effect — effects run in declaration order, so the ref is current
  // by the time the fetch reads it.
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    if (!enabled) return;

    const controller = new AbortController();

    fetcherRef
      .current(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setError(null);
      })
      .catch((cause: unknown) => {
        // An intentional abort surfaces here too. Without this guard, changing
        // the selected day would flash a spurious "connection failed".
        if (controller.signal.aborted) return;
        setError(describeError(cause));
      })
      .finally(() => {
        if (controller.signal.aborted) return;
        setSettledKey(key);
      });

    return () => controller.abort();
  }, [enabled, key]);

  const refetch = useCallback(() => setNonce((n) => n + 1), []);

  return {
    data,
    error,
    loading: enabled && settledKey !== key,
    refetch,
    setData,
  };
}
