import { BRAND_GLYPH_SHAPES } from '@/components/brandGlyphs';

/**
 * Pure logic for the ambient backdrop. React-free on purpose: the Vitest glob
 * is `src/**\/*.test.ts` (`.ts` only), so keeping the maths here is what lets
 * the field be unit tested without widening it. Same split as `nav.ts` and
 * `onboardingModel.ts`.
 */

/** Lifecycle variants — see `.vg-glyph-*` in theme.css. */
export const VARIANTS = ['a', 'b', 'c'] as const;
export type Variant = (typeof VARIANTS)[number];

/**
 * Deliberately slower than the clients app's 8/9/10s. docs/roadmap.md §1 sets
 * this surface's motion budget at "near-zero, functional only" — these cycles
 * hold the respawn rate to ~2.1/s against ~4.2/s, which is the difference between
 * texture and twinkle for someone who has this open all day. See §0.4.
 */
export const CYCLE_SECONDS: Record<Variant, number> = { a: 14, b: 17, c: 20 };

/**
 * Slot counts, not on-screen counts: each slot rests fully transparent for the
 * last ~2s of its cycle, so roughly six sevenths of these are visible at any
 * moment. Matched to the clients app's 38 by founder request. The long cycles
 * above are what keep the respawn rate (~2.1/s) well under the clients app's
 * ~4.2/s despite the comparable count.
 */
export const SLOT_COUNT = 36;
/** Slots beyond this are hidden on phones, where the safe band is short. */
export const MOBILE_SLOT_COUNT = 16;

export interface GlyphSpawn {
  /** Index into `BRAND_GLYPH_SHAPES`. */
  shape: number;
  /** Percentages of the *field box*, not the viewport. */
  top: number;
  left: number;
  /** Rendered size in px. */
  size: number;
  rotate: number;
  opacity: number;
  /** The second tier — `--color-glyph-soft` rather than the accent. */
  soft: boolean;
}

/**
 * One glyph's randomised appearance. Pure and injectable so it can be unit
 * tested and so the first paint can be seeded deterministically.
 */
export function createSpawn(rand: () => number): GlyphSpawn {
  return {
    shape: Math.floor(rand() * BRAND_GLYPH_SHAPES.length),
    top: 4 + rand() * 84,
    left: 4 + rand() * 84,
    size: 34 + rand() * 46,
    // Tighter than clients' ±40°: orderly and tool-like reads calmer, which is
    // what a workspace wants.
    rotate: rand() * 30 - 15,
    // Still well under the clients app's 0.10-0.20 peak. These sit behind
    // opaque cards and, in the gutters, on the light page — where 0.2 alpha
    // of the accent is a legible blue scribble competing with money figures.
    // At 0.07-0.12 a stroke lands a touch darker than --color-hair (0.07) and
    // still reads as grain rather than line art.
    //
    // Stated as ratios rather than as literal hexes on purpose: the ramp was
    // repainted from cerulean to azure on 2026-08-21 and the reasoning held
    // unchanged, because it was always about ALPHA against the page, never
    // about the specific hue.
    opacity: 0.07 + rand() * 0.05,
    soft: rand() > 0.6,
  };
}

/**
 * Small deterministic PRNG (mulberry32) — gives the initial field a stable
 * layout instead of a different scramble on every mount, and makes the first
 * paint testable. Respawns after that use `Math.random`.
 */
export function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface FieldSlot {
  key: number;
  variant: Variant;
  /** Negative, so the slot starts partway through its cycle. */
  delay: number;
  initial: GlyphSpawn;
  hiddenOnMobile: boolean;
}

/** The seeded initial field. Deterministic for a given seed. */
export function buildField(seed = 0x5a17c0de): FieldSlot[] {
  const rand = mulberry32(seed);
  return Array.from({ length: SLOT_COUNT }, (_, index) => {
    const variant = VARIANTS[index % VARIANTS.length]!;
    return {
      key: index,
      variant,
      // Negative delay starts each slot partway in, so the field is already
      // populated on arrival instead of fading up from an empty screen.
      delay: -(rand() * CYCLE_SECONDS[variant]),
      initial: createSpawn(rand),
      hiddenOnMobile: index >= MOBILE_SLOT_COUNT,
    };
  });
}

/**
 * Whether the backdrop paints its own gradient wash.
 *
 * Suppressed only on the landing page, which paints a stronger one of its own —
 * stacking both reads muddy.
 *
 * The field itself is full-bleed on every surface. It used to be inset clear of
 * `AppShell`'s glass chrome to stop the `backdrop-filter` invalidating on an
 * idle screen, but that is precisely what makes glyphs visible *through* the
 * chrome, which is the point of the Liquid Glass direction. See
 * docs/roadmap.md §0.5 for the cost that was accepted and what was kept off the
 * table in exchange.
 */
export function paintsOwnWash(path: string, authenticated: boolean): boolean {
  // Anonymous `/` is the marketing landing page, not the dashboard home.
  const isLanding = !authenticated && path === '/';
  return !isLanding;
}
