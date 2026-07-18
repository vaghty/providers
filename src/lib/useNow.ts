import { useEffect, useState } from 'react';

/**
 * A clock as state.
 *
 * Calling `Date.now()` during render makes the render impure — two renders
 * with identical inputs produce different output, and nothing schedules an
 * update when the wall clock moves past a boundary. Screens that ask "what is
 * still upcoming" or "where does the now-line sit" need the clock to be a
 * dependency, not an ambient read.
 */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
}
