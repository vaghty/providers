import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';
import { manifest } from './src/pwa/manifest.ts';
import { NAVIGATE_FALLBACK_DENYLIST } from './src/pwa/denylist.ts';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Registration is ours (src/pwa/registerPwa.ts) — the plugin's injected
      // script only knows how to auto-update, and a dashboard that reloads
      // itself out from under a provider mid-edit is not acceptable.
      injectRegister: null,
      registerType: 'prompt',
      strategies: 'generateSW',
      filename: 'sw.js',
      manifestFilename: 'manifest.webmanifest',
      manifest,
      includeAssets: [
        'favicon.svg',
        'favicon.ico',
        'favicon-96.png',
        'icons/*.png',
        'fonts/*.woff2',
      ],
      workbox: {
        globPatterns: [
          '**/*.{js,css,html}',
          'favicon.{svg,ico}',
          'favicon-96.png',
          'fonts/*.woff2',
          'icons/*.png',
        ],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: NAVIGATE_FALLBACK_DENYLIST,
        cleanupOutdatedCaches: true,
        skipWaiting: false,
        clientsClaim: false,
        runtimeCaching: [
          {
            // One rule, and it caches nothing. Unlike the clients app there is
            // deliberately no uploads-image exception here: everything this app
            // fetches cross-origin is behind auth, and the invariant "no API
            // bytes ever touch disk in the authed app" is only worth having if
            // it is absolute and auditable in a single line.
            //
            // Cache Storage is unencrypted and outlives a logout unless purged.
            // The downside of caching here is a provider's client list and
            // phone numbers sitting on a shared or resold Android handset; the
            // upside is a dashboard that renders stale numbers offline. That is
            // not a trade worth making.
            //
            // No retry/replay plugin either: the backend revokes the entire
            // refresh-token family on token reuse, so a Workbox queue replaying
            // a request would sign the provider out of every device.
            urlPattern: ({ sameOrigin }) => !sameOrigin,
            handler: 'NetworkOnly',
          },
        ],
      },
      devOptions: {
        // Off unless asked for — see src/pwa/registerPwa.ts for the localhost
        // scope collision this avoids.
        enabled: process.env.VITE_PWA_DEV === '1',
        type: 'module',
        navigateFallback: 'index.html',
        suppressWarnings: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // 5173 belongs to the clients app — the backend's payment callback redirects
    // to it by fixed URL, so it cannot move. Both apps must be runnable at once.
    port: 5174,
    strictPort: true,
    // Lets the dev server answer to `providers.localhost`, which is what makes a
    // real service worker testable without colliding with the clients app.
    host: true,
  },
  test: {
    include: ['src/**/*.test.ts'],
    passWithNoTests: true,
  },
});
