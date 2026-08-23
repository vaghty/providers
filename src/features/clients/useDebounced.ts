import { useEffect, useState } from 'react';

/**
 * The value, held back until it stops changing for `delayMs`.
 *
 * Used to key the CRM search. Typing "مریم" is five renders and would be five
 * requests keyed five ways; the cache would then hold four responses nobody
 * will ever look at, and on a slow connection the last one to arrive is not
 * necessarily the last one asked for.
 *
 * Cancellation is not this hook's job and deliberately so — `http.ts` already
 * threads an `AbortController` through every request, and `useResource`
 * aborts the previous one when its key changes. Debouncing reduces how many
 * requests are made; aborting decides which of the ones in flight is allowed
 * to win. Both are needed and neither replaces the other.
 */
export function useDebounced<T>(value: T, delayMs = 300): T {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return settled;
}
