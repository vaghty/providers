/**
 * The web app manifest, as typed data. See `clients/src/pwa/manifest.ts` for the
 * rationale; this is the providers counterpart and differs only in naming and
 * palette.
 *
 * The colours here track what this app actually ships — the blue ramp in
 * `src/styles/theme.css`. docs/brand-asset-generation.md records a decision to
 * unify both surfaces on indigo `#4f46e5`, but that is a full theme repaint
 * (roadmap §8 open decision 1, "do not act during this build"). Shipping the
 * indigo here first would mean an installed icon and splash screen that clash
 * with the blue UI they open into, so this stays blue until the repaint lands.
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
  theme_color: '#0077b6',
  background_color: '#f6f9fb',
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
