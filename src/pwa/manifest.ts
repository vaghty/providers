/**
 * The web app manifest, as typed data. See `clients/src/pwa/manifest.ts` for the
 * rationale; this is the providers counterpart and differs only in naming and
 * palette.
 *
 * The colours here track what this app actually ships — now the Vaghty Token
 * Standard's azure ramp in `src/styles/theme.css`.
 *
 * This file used to carry the cerulean `#0077b6` with a note that it would
 * "stay blue until the repaint lands", because shipping a different palette
 * here first would mean an installed icon and splash screen that clash with
 * the UI they open into. THE REPAINT HAS LANDED — providers on 2026-08-21
 * (D2-T10), customers the same day (D3-T09) — so these are the azure values,
 * and both apps' manifests now agree with each other and with the landing
 * site. The retired note is kept in this paragraph rather than deleted, so
 * the next person can see the constraint was satisfied rather than forgotten.
 */

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose: 'any' | 'maskable';
}

export interface WebManifest {
  id: string;
  name: string;
  short_name: string;
  description: string;
  lang: string;
  dir: 'rtl' | 'ltr';
  start_url: string;
  scope: string;
  display: 'standalone' | 'browser' | 'minimal-ui' | 'fullscreen';
  orientation: 'portrait' | 'landscape' | 'any';
  theme_color: string;
  background_color: string;
  icons: ManifestIcon[];
}

export const manifest: WebManifest = {
  id: '/',
  name: 'پنل وقتی',
  short_name: 'پنل وقتی',
  description: 'مدیریت نوبت‌ها، خدمات و ساعات کاری',
  lang: 'fa',
  dir: 'rtl',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  orientation: 'portrait',
  theme_color: '#005385',
  background_color: '#f6f8fc',
  icons: [
    {
      src: '/icons/icon-192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: '/icons/icon-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: '/icons/icon-maskable-192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'maskable',
    },
    {
      src: '/icons/icon-maskable-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
};
