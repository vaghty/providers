import { describe, expect, it } from 'vitest';
import {
  buildField,
  createSpawn,
  paintsOwnWash,
  CYCLE_SECONDS,
  MOBILE_SLOT_COUNT,
  SLOT_COUNT,
  VARIANTS,
} from '@/components/ambientField';
import { BRAND_GLYPH_LABELS, BRAND_GLYPH_SHAPES } from '@/components/brandGlyphs';

/** Deterministic stand-ins for Math.random covering the closed interval. */
const always = (value: number) => () => value;

/** Cycles 0, 0.1, … 0.9 so each field gets a different draw. */
function sequence(): () => number {
  let i = 0;
  return () => {
    const v = (i % 10) / 10;
    i += 1;
    return v;
  };
}

describe('createSpawn', () => {
  it('keeps every glyph inside the field bounds', () => {
    for (let i = 0; i < 200; i += 1) {
      const spawn = createSpawn(Math.random);
      // Glyphs reach 100px, so the margin is what stops them half-clipping.
      expect(spawn.top).toBeGreaterThanOrEqual(4);
      expect(spawn.top).toBeLessThanOrEqual(88);
      expect(spawn.left).toBeGreaterThanOrEqual(4);
      expect(spawn.left).toBeLessThanOrEqual(88);
    }
  });

  it('keeps opacity in the paper-grain band so text contrast is untouched', () => {
    // This is the contrast guard. If someone later "makes it more visible",
    // this is the test that should stop them — see docs/roadmap.md §0.4.
    for (let i = 0; i < 200; i += 1) {
      const { opacity } = createSpawn(Math.random);
      expect(opacity).toBeGreaterThanOrEqual(0.07);
      expect(opacity).toBeLessThanOrEqual(0.12 + Number.EPSILON);
    }
  });

  it('keeps rotation shallow enough to read as orderly', () => {
    for (let i = 0; i < 200; i += 1) {
      const { rotate } = createSpawn(Math.random);
      expect(Math.abs(rotate)).toBeLessThanOrEqual(15);
    }
  });

  it('always picks a shape that exists', () => {
    for (let i = 0; i < 200; i += 1) {
      const { shape } = createSpawn(Math.random);
      expect(shape).toBeGreaterThanOrEqual(0);
      expect(shape).toBeLessThan(BRAND_GLYPH_SHAPES.length);
      expect(BRAND_GLYPH_SHAPES[shape]).toBeDefined();
    }
  });

  it('never indexes past the shape list when rand() returns its max', () => {
    // Math.random is [0,1); 0.999… must still land on the last shape.
    const { shape } = createSpawn(always(0.999999));
    expect(shape).toBe(BRAND_GLYPH_SHAPES.length - 1);
  });

  it('produces the minimum of each range at rand() === 0', () => {
    expect(createSpawn(always(0))).toEqual({
      shape: 0,
      top: 4,
      left: 4,
      size: 34,
      rotate: -15,
      opacity: 0.07,
      soft: false,
    });
  });

  it('is deterministic for a given sequence', () => {
    expect(createSpawn(sequence())).toEqual(createSpawn(sequence()));
  });
});

describe('BRAND_GLYPH_SHAPES', () => {
  it('has every shape defined', () => {
    // Catches a deleted fragment or a stray comma leaving a hole in the array,
    // which would otherwise render as an occasional invisible glyph.
    expect(BRAND_GLYPH_SHAPES).toHaveLength(16);
    for (const shape of BRAND_GLYPH_SHAPES) {
      expect(shape).toBeDefined();
    }
  });

  it('has a label for every shape', () => {
    expect(BRAND_GLYPH_LABELS).toHaveLength(BRAND_GLYPH_SHAPES.length);
  });
});

describe('field tuning', () => {
  it('hides some but not all slots on mobile', () => {
    expect(MOBILE_SLOT_COUNT).toBeGreaterThan(0);
    expect(MOBILE_SLOT_COUNT).toBeLessThan(SLOT_COUNT);
  });

  it('gives every variant a positive cycle duration', () => {
    // Catches adding a variant in theme.css without a duration here.
    for (const variant of VARIANTS) {
      expect(CYCLE_SECONDS[variant]).toBeGreaterThan(0);
    }
  });
});

describe('buildField', () => {
  it('builds one slot per configured slot', () => {
    expect(buildField()).toHaveLength(SLOT_COUNT);
  });

  it('starts every slot partway through its own cycle', () => {
    // A negative delay is what makes the field arrive already populated
    // instead of fading up from an empty screen.
    for (const slot of buildField()) {
      expect(slot.delay).toBeLessThanOrEqual(0);
      expect(slot.delay).toBeGreaterThan(-CYCLE_SECONDS[slot.variant]);
    }
  });

  it('uses every variant so the cycles stay out of phase', () => {
    const used = new Set(buildField().map((slot) => slot.variant));
    expect(used.size).toBe(VARIANTS.length);
  });

  it('hides exactly the slots above the mobile cap', () => {
    const hidden = buildField().filter((slot) => slot.hiddenOnMobile);
    expect(hidden).toHaveLength(SLOT_COUNT - MOBILE_SLOT_COUNT);
  });

  it('is deterministic, so the first paint is stable across reloads', () => {
    expect(buildField()).toEqual(buildField());
  });

  it('produces a different field for a different seed', () => {
    expect(buildField(1)).not.toEqual(buildField(2));
  });
});

describe('paintsOwnWash', () => {
  it('paints a wash on every authenticated surface', () => {
    for (const path of ['/', '/calendar', '/bookings', '/bookings/42']) {
      expect(paintsOwnWash(path, true)).toBe(true);
    }
  });

  it('suppresses its wash on the landing page only', () => {
    // Anonymous `/` is the marketing page, which paints a stronger one; two
    // stacked washes read muddy.
    expect(paintsOwnWash('/', false)).toBe(false);
    expect(paintsOwnWash('/login', false)).toBe(true);
  });
});
