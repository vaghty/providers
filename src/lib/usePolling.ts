import { useEffect, useRef } from 'react';

/**
 * Visibility-aware polling. The backend has no realtime channel, and the
 * calendar sits open on a shop counter all day — but polling a hidden tab is
 * pure waste, so this pauses while the document is hidden and fires an
 * immediate catch-up call on the way back rather than waiting out the interval.
 */
export function usePolling(
  callback: () => void,
  intervalMs: number,
  enabled = true,
): void {
  const callbackRef = useRef(callback);

  // Assigned from an effect, not during render — a ref written during render
  // is not safe under concurrent rendering. Declared before the polling effect
  // so it is always current by the time the interval reads it.
  useEffect(() => {
    callbackRef.current = callback;
  });

  // Catch up when polling is re-enabled — the same courtesy the visibility path
  // already extends. Callers disable this while the API is unreachable, so the
  // transition back to `true` is exactly the moment the data is most stale.
  // Kept in its own effect so the polling effect below still runs once per
  // mount; folding it in would fire an extra request on every mount.
  const wasEnabled = useRef(enabled);
  useEffect(() => {
    if (enabled && !wasEnabled.current) callbackRef.current();
    wasEnabled.current = enabled;
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    let timer: ReturnType<typeof setInterval> | null = null;

    function start() {
      if (timer !== null) return;
      timer = setInterval(() => callbackRef.current(), intervalMs);
    }

    function stop() {
      if (timer === null) return;
      clearInterval(timer);
      timer = null;
    }

    function onVisibility() {
      if (document.hidden) {
        stop();
        return;
      }
      // Catch up immediately — a provider returning to the tab wants the
      // current state, not the state from up to `intervalMs` ago.
      callbackRef.current();
      start();
    }

    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
    };
  }, [intervalMs, enabled]);
}
