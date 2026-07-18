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
 * `deps` is the cache key — change it and the request re-fires.
 */
export function useFetch<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: readonly unknown[] = [],
  options: { enabled?: boolean } = {},
): FetchState<T> {
  const enabled = options.enabled ?? true;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [nonce, setNonce] = useState(0);

  // Held in a ref so a caller passing an inline arrow does not retrigger the
  // effect on every render.
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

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
        setLoading(false);
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, nonce, ...deps]);

  const refetch = useCallback(() => setNonce((n) => n + 1), []);

  return { data, error, loading, refetch, setData };
}
