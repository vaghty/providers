import { describe, expect, it } from 'vitest';
import { isDenied } from '@/pwa/denylist';

/**
 * A denylist entry that is too broad does not fail loudly — it makes the service
 * worker refuse to serve the app shell for a route, so that route breaks offline
 * and, in production, falls through to whatever nginx decides. Every dashboard
 * route is a deep link a provider may have bookmarked or reopened from the home
 * screen, so all of them have to reach the shell.
 */
describe('navigate fallback denylist', () => {
  it('lets every application route fall through to the app shell', () => {
    const appRoutes = [
      '/',
      '/login',
      '/onboarding',
      '/calendar',
      '/bookings',
      '/bookings/8f14e45f-ceea-467a-9f0b-6c1e39d1e2a1',
      '/clients',
      '/clients/8f14e45f-ceea-467a-9f0b-6c1e39d1e2a1',
      '/services',
      '/schedule',
      '/stats',
      '/earnings',
      '/profile',
      '/settings',
      // Paths that merely start with a denied prefix's letters must still
      // resolve; the patterns are anchored to full segments for this reason.
      '/assetsomething',
      '/iconic',
      '/some-unknown-page',
    ];

    for (const route of appRoutes) {
      expect(isDenied(route), `${route} must reach the app shell`).toBe(false);
    }
  });

  it('denies the real files nginx serves directly', () => {
    const staticFiles = [
      '/assets/index-abc123.js',
      '/assets/index-abc123.css',
      '/fonts/Vazirmatn-Bold.woff2',
      '/icons/icon-192.png',
      '/icons/apple-touch-icon-180.png',
      '/sw.js',
      '/workbox-948e45c5.js',
      '/manifest.webmanifest',
      '/favicon.svg',
      '/favicon.ico',
      '/favicon-96.png',
      '/.well-known/assetlinks.json',
    ];

    for (const file of staticFiles) {
      expect(isDenied(file), `${file} must not get the app shell`).toBe(true);
    }
  });
});
