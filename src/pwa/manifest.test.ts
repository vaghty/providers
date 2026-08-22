import { describe, expect, it } from 'vitest';
import { manifest } from '@/pwa/manifest';

/**
 * Guards the values that have to agree with something outside this file, and the
 * ones a browser silently ignores when wrong. The realistic failure here is a
 * copy-paste between this app and clients — same shape, different palette and
 * names — which produces an installed app wearing the other product's identity.
 */
describe('web app manifest', () => {
  it('declares the app as Persian and RTL, matching index.html', () => {
    expect(manifest.lang).toBe('fa');
    expect(manifest.dir).toBe('rtl');
  });

  it('is installable as a standalone app rooted at the origin', () => {
    expect(manifest.display).toBe('standalone');
    // A start_url outside scope makes the manifest silently non-installable.
    expect(manifest.start_url).toBe(manifest.scope);
    expect(manifest.scope).toBe('/');
  });

  it('carries the Vaghty Token Standard palette, shared with every surface', () => {
    // These used to be this app's own cerulean, deliberately, so an installed
    // icon and splash would not clash with the UI they open into. The repaint
    // landed on 2026-08-21 (D2-T10 here, D3-T09 in customers), so the
    // constraint is now satisfied the other way: azure-700 is what BOTH apps
    // and the landing site ship, and this assertion is what stops one of them
    // drifting back.
    //
    // azure-700 #005385 rather than the brighter azure-500: Android derives
    // status-bar text colour from theme_color, and only the deep step
    // reliably gets white — the same reason azure-500 is banned as
    // light-mode text throughout the system.
    expect(manifest.theme_color).toBe('#005385');
    expect(manifest.background_color).toBe('#f6f8fc');
    expect(manifest.short_name).toBe('پنل وقتی');
  });

  it('ships a maskable pair at both sizes', () => {
    const maskable = manifest.icons.filter(
      (icon) => icon.purpose === 'maskable',
    );
    // Android crops a non-maskable icon into a circle, clipping the mark.
    expect(maskable.map((icon) => icon.sizes).sort()).toEqual([
      '192x192',
      '512x512',
    ]);
  });

  it('ships a plain pair at both sizes', () => {
    const plain = manifest.icons.filter((icon) => icon.purpose === 'any');
    expect(plain.map((icon) => icon.sizes).sort()).toEqual([
      '192x192',
      '512x512',
    ]);
  });

  it('points every icon at a real public path', () => {
    for (const icon of manifest.icons) {
      expect(icon.src.startsWith('/icons/')).toBe(true);
      expect(icon.type).toBe('image/png');
    }
  });
});
