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

  it('carries the providers palette, not the clients one', () => {
    // The blue this app actually ships. docs/brand-asset-generation.md records
    // a decision to unify both surfaces on indigo #4f46e5, but that is a full
    // theme repaint — shipping it here first would mean an installed icon and
    // splash that clash with the blue UI they open into.
    expect(manifest.theme_color).toBe('#0077b6');
    expect(manifest.background_color).toBe('#f6f9fb');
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
