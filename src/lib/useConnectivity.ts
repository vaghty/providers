import { useEffect, useState } from 'react';
import { onReachabilityChange } from '@/api/http';

/**
 * Whether the app can currently reach the API.
 *
 * Deliberately not a wrapper around `navigator.onLine`. That flag answers "does
 * this device have a network route", not "is the API reachable", and on the
 * networks this app runs over the two disagree often: a captive portal, a
 * filtered ISP, or mobile data that attaches without routing all report
 * `onLine === true` while every request fails. Trusting it would mean showing a
 * healthy UI over a dead app.
 *
 * So API outcomes are the source of truth and `navigator.onLine` is used only
 * where it is reliable: `false` genuinely means offline, and the `online` event
 * is a good moment to be optimistic and let the next poll confirm.
 */
export type Connectivity = 'online' | 'offline';

export type ConnectivityEvent =
  | 'api-reachable'
  | 'api-unreachable'
  | 'browser-online'
  | 'browser-offline';

/**
 * Pure state machine, exported so `useConnectivity.test.ts` can drive it
 * directly — the hook around it is just wiring.
 */
export function nextConnectivity(
  current: Connectivity,
  event: ConnectivityEvent,
): Connectivity {
  switch (event) {
    case 'api-unreachable':
    case 'browser-offline':
      return 'offline';
    case 'api-reachable':
      return 'online';
    case 'browser-online':
      // Optimistic: the interface is back, so stop showing the warning and let
      // the resumed poll tell us if the API is still unreachable.
      return current === 'offline' ? 'online' : current;
  }
}

function initialConnectivity(): Connectivity {
  // `onLine` is only trusted for its negative here; an optimistic start avoids
  // flashing an offline banner before the first request has had a chance to run.
  return typeof navigator !== 'undefined' && navigator.onLine === false
    ? 'offline'
    : 'online';
}

export function useConnectivity(): Connectivity {
  const [state, setState] = useState<Connectivity>(initialConnectivity);

  useEffect(() => {
    function apply(event: ConnectivityEvent) {
      setState((current) => nextConnectivity(current, event));
    }

    const unsubscribe = onReachabilityChange((reachability) => {
      apply(reachability === 'reachable' ? 'api-reachable' : 'api-unreachable');
    });
    const handleOnline = () => apply('browser-online');
    const handleOffline = () => apply('browser-offline');

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return state;
}
