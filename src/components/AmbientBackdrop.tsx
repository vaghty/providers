import { useMemo, useState, type CSSProperties } from 'react';
import { useLocation } from 'wouter';
import { useSession } from '@/auth/session';
import { BRAND_GLYPH_SHAPES } from '@/components/brandGlyphs';
import {
  buildField,
  createSpawn,
  paintsOwnWash,
  type GlyphSpawn,
  type Variant,
} from '@/components/ambientField';

/**
 * Read once, at module evaluation — which, because this module is lazy-loaded,
 * is mount time. theme.css also neutralises the animation under reduced motion,
 * but that rule leans on `animation-iteration-count: 1` in the global
 * kill-switch to stop `animationiteration` firing in a 0.01ms hot loop. This
 * check removes the dependency on a rule nobody remembers is load-bearing.
 *
 * It does not react to an OS toggle flipped mid-session. For a decorative layer
 * whose visual side the CSS handles live regardless, that is acceptable.
 */
const REDUCED_MOTION =
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches;

interface GlyphSlotProps {
  variant: Variant;
  /** Negative, so the slot starts partway through its cycle. */
  delay: number;
  initial: GlyphSpawn;
  hiddenOnMobile: boolean;
}

/**
 * A single spawning glyph. Owns its own state, so a respawn re-renders one
 * small SVG and nothing else — the home page's agenda poll and every route
 * change re-render the tree without ever disturbing the field.
 *
 * Respawn is driven by `onAnimationIteration`, which fires exactly at the loop
 * boundary — the one moment opacity is 0 — so the glyph moves and changes shape
 * invisibly. No timers, no cleanup, no drift, and the browser pauses it for
 * free when the tab is backgrounded.
 */
function GlyphSlot({
  variant,
  delay,
  initial,
  hiddenOnMobile,
}: GlyphSlotProps) {
  const [spawn, setSpawn] = useState(initial);

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={[
        'vg-glyph',
        REDUCED_MOTION ? '' : `vg-glyph-${variant}`,
        spawn.soft ? 'text-(--color-glyph-soft)' : 'text-(--color-accent)',
        hiddenOnMobile ? 'hidden sm:block' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        {
          top: `${spawn.top}%`,
          // Logical, so the field mirrors correctly in RTL without a second rule.
          insetInlineStart: `${spawn.left}%`,
          width: `${spawn.size}px`,
          height: `${spawn.size}px`,
          animationDelay: `${delay}s`,
          // The shared keyframes read these, which is how 36 differently
          // randomised glyphs get by with three keyframe definitions.
          '--vg-o': spawn.opacity,
          '--vg-r': `${spawn.rotate}deg`,
        } as CSSProperties
      }
      onAnimationIteration={
        REDUCED_MOTION ? undefined : () => setSpawn(createSpawn(Math.random))
      }
    >
      {BRAND_GLYPH_SHAPES[spawn.shape]}
    </svg>
  );
}

/**
 * Ambient workspace backdrop: a faint accent wash with trade glyphs that fade
 * in over 2.5s, linger 7–11s, and fade back out at fresh random positions.
 *
 * Purely ornamental — `aria-hidden`, `pointer-events-none`, and behind all
 * content, so it can never intercept a tap or reach a screen reader. Fixed to
 * the viewport, so it costs one paint layer rather than growing with the page.
 *
 * Full-bleed on every surface, deliberately: the glass chrome's
 * `backdrop-filter` samples whatever is painted beneath it, so running the
 * field under the sidebar, topbar and tab bar is what makes glyphs drift
 * *through* them. Content cards show them too, via the translucent
 * `--color-surface-veil` tier. See docs/roadmap.md §0.5.
 *
 * Under `prefers-reduced-motion` the override in theme.css drops the animation
 * and `.vg-glyph`'s base opacity — which is the *peak*, not zero — leaves a
 * static scatter rather than a blank screen. That inversion is intentional.
 */
export function AmbientBackdrop() {
  const [path] = useLocation();
  const { status } = useSession();
  const slots = useMemo(() => buildField(), []);

  const wash = paintsOwnWash(path, status === 'authenticated');

  return (
    <div
      aria-hidden="true"
      className="vg-glyph-field pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* One weak wash so the glyphs have somewhere to sit instead of reading
          as marks scattered on flat paper. Skipped on the landing page, which
          paints a stronger one of its own. */}
      {wash && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(48rem 28rem at 50% -12%, var(--color-accent-wash), transparent 72%)',
          }}
        />
      )}

      {slots.map(({ key, ...slot }) => (
        <GlyphSlot key={key} {...slot} />
      ))}
    </div>
  );
}

export default AmbientBackdrop;
