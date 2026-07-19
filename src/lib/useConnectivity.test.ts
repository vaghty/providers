import { describe, expect, it } from 'vitest';
import { nextConnectivity } from '@/lib/useConnectivity';

/**
 * The state machine, driven directly. The hook around it is event wiring with
 * nothing to assert that would not just be re-testing addEventListener.
 */
describe('nextConnectivity', () => {
  it('goes offline when the API cannot be reached', () => {
    expect(nextConnectivity('online', 'api-unreachable')).toBe('offline');
  });

  it('goes offline when the browser says the interface is down', () => {
    expect(nextConnectivity('online', 'browser-offline')).toBe('offline');
  });

  it('recovers as soon as any API response arrives', () => {
    expect(nextConnectivity('offline', 'api-reachable')).toBe('online');
  });

  it('is optimistic when the interface comes back', () => {
    // The `online` event means a route exists, not that the API answers. Being
    // optimistic clears the warning and lets the resumed poll decide; staying
    // pessimistic would leave the banner up until the next poll interval.
    expect(nextConnectivity('offline', 'browser-online')).toBe('online');
  });

  it('does not let a stale browser event override a live API failure', () => {
    // This is the case that matters on the networks this app runs over:
    // navigator.onLine reports true through captive portals and filtered ISPs,
    // so an API failure must outrank it.
    const afterFailure = nextConnectivity('online', 'api-unreachable');
    expect(afterFailure).toBe('offline');
    expect(nextConnectivity(afterFailure, 'api-unreachable')).toBe('offline');
  });

  it('stays online when already online and the interface reconnects', () => {
    expect(nextConnectivity('online', 'browser-online')).toBe('online');
  });
});
