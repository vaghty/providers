import type { ReactNode } from 'react';

/**
 * Decorative shapes for the ambient backdrop — the barber's tools plus the
 * vocabulary of running the shop: the day, the money, the growth curve, the
 * link you put in your bio.
 *
 * These are **inner-SVG fragments, not components**, and that is load-bearing:
 * the backdrop swaps a slot's glyph on every respawn, and swapping one
 * component for another would make React replace the `<svg>` element — the
 * very element carrying the running CSS animation — restarting it mid-cycle as
 * a visible pop. Rendering shapes inside a stable `<svg>` reconciles only the
 * children, so the animation runs uninterrupted. Do not "clean this up" into
 * components.
 *
 * Kept out of `components/icons.tsx` on purpose: those ship in the entry chunk
 * for the nav, whereas these are only imported by the lazy-loaded
 * `AmbientBackdrop` and must not reach the critical path.
 *
 * Scissors, razor, comb and clippers are carried over from the clients app
 * unchanged. That is deliberate — the trade vocabulary is shared, and redrawing
 * it differently would make the two surfaces read as two brands.
 *
 * Authored on a 24×24 grid, stroked with `currentColor` by the caller. Every
 * arc has r ≥ half its chord, so no radius auto-scaling occurs. Review them at
 * full opacity in `/dev/gallery` — at ~10% alpha in the live field a broken path
 * is invisible.
 */
export const BRAND_GLYPH_SHAPES: ReactNode[] = [
  // Calendar with agenda rows — the day this whole app is built around
  <>
    <rect x="3" y="4.5" width="18" height="16.5" rx="2.5" />
    <path d="M3 9.5h18" />
    <path d="M8 2.5v4M16 2.5v4" />
    <path d="M7 13h4M7 17h8" />
  </>,
  // Clock
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 6.8V12l3.6 2.2" />
  </>,
  // Banknote
  <>
    <rect x="2.5" y="6" width="19" height="12" rx="2" />
    <circle cx="12" cy="12" r="2.8" />
    <path d="M6 9.8v4.4M18 9.8v4.4" />
  </>,
  // Wallet — the card slot is an exact semicircle (chord 4.8 = 2r)
  <>
    <path d="M3.5 8A2.5 2.5 0 0 1 6 5.5h11.5V9" />
    <path d="M3.5 8v9.5A2.5 2.5 0 0 0 6 20h12.5a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2H5" />
    <path d="M20.5 13.2h-3.3a2.4 2.4 0 0 0 0 4.8h3.3" />
  </>,
  // Receipt
  <>
    <path d="M5 3.5h14v17l-2.8-1.7-2.8 1.7-2.8-1.7-2.8 1.7L5 18.8Z" />
    <path d="M8 8h8M8 11.5h8M8 15h5" />
  </>,
  // Trending up — the reason anyone opens a dashboard twice
  <>
    <path d="M3.5 20.5h17" />
    <path d="M5.5 16.5 10 11.2l3.3 3L19 7.5" />
    <path d="M14.8 7.5H19v4.2" />
  </>,
  // Storefront
  <>
    <path d="M4 9.8h16v9.7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5Z" />
    <path d="M3 9.8 5 4.2a1 1 0 0 1 .94-.7h12.12a1 1 0 0 1 .94.7L21 9.8" />
    <path d="M3 9.8h18" />
    <path d="M9.5 21v-5.2h5V21" />
  </>,
  // Barber chair — ownership, not service
  <>
    <path d="M4.5 13.5h15a1 1 0 0 1 0 2h-15a1 1 0 0 1 0-2Z" />
    <path d="M7 13.5V7.5a2.5 2.5 0 0 1 2.5-2.5h5A2.5 2.5 0 0 1 17 7.5v6" />
    <path d="M12 15.5v3.5" />
    <path d="M8.5 21h7" />
  </>,
  // Scissors — the through-line of the brand
  <>
    <circle cx="6.5" cy="6.5" r="2.8" />
    <circle cx="6.5" cy="17.5" r="2.8" />
    <path d="M20 4.5 9 15.2M14.7 14.2 20 19.5M9 8.8l3 3" />
  </>,
  // Straight razor
  <>
    <path d="M3.5 13.5 13 4a3.2 3.2 0 0 1 4.5 4.5l-4 4Z" />
    <path d="M3.5 13.5h10" />
    <path d="M14.5 15.5 20 21" />
  </>,
  // Barber comb
  <>
    <path d="M3 8.5h18v2.2a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Z" />
    <path d="M6.5 8.5V4M10 8.5V4M14 8.5V4M17.5 8.5V4" />
  </>,
  // Clippers
  <>
    <rect x="6.5" y="8" width="11" height="12" rx="2.2" />
    <path d="M6.5 12h11" />
    <path d="M8 8V5.5M11 8V4.5M13 8V4.5M16 8V5.5" />
  </>,
  // Share — the public booking link. Drawn as three nodes rather than two
  // interlocking 45° capsules: a chain needs arc-flag guesswork to stay
  // symmetric, and nodes read the same at 34–80px.
  <>
    <circle cx="18" cy="5.5" r="2.5" />
    <circle cx="18" cy="18.5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <path d="M8.2 10.8 15.8 6.7M8.2 13.2l7.6 4.1" />
  </>,
  // Bell — the reminder that keeps a chair from sitting empty.
  // The dome is an exact semicircle (chord 8.2 = 2r).
  <>
    <path d="M17.5 16.5h-11a2.5 2.5 0 0 0 1.4-2.2V11a4.1 4.1 0 0 1 8.2 0v3.3a2.5 2.5 0 0 0 1.4 2.2Z" />
    <path d="M12 6.9V4.5" />
    <path d="M10.3 19.2a2 2 0 0 0 3.4 0" />
  </>,
  // Check in a circle — an appointment that actually happened
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M8.2 12.3 11 15l5-5.6" />
  </>,
  // Client group — mirrors UsersIcon in icons.tsx on purpose
  <>
    <circle cx="9.5" cy="8.5" r="3.2" />
    <path d="M3.5 20c0-3.3 2.7-5.6 6-5.6s6 2.3 6 5.6" />
    <path d="M16.2 5.6a3.2 3.2 0 0 1 0 5.8" />
    <path d="M17.8 15c2.1.6 3.7 2.4 3.7 5" />
  </>,
];

/**
 * Persian labels, index-aligned with `BRAND_GLYPH_SHAPES`. Used only by the
 * DEV-only gallery so a reviewer can tell which shape failed to draw; the live
 * field is `aria-hidden` and never surfaces these.
 */
export const BRAND_GLYPH_LABELS: string[] = [
  'تقویم',
  'ساعت',
  'اسکناس',
  'کیف پول',
  'رسید',
  'رشد',
  'مغازه',
  'صندلی آرایشگاه',
  'قیچی',
  'تیغ',
  'شانه',
  'ماشین اصلاح',
  'اشتراک‌گذاری',
  'زنگ یادآوری',
  'تأیید',
  'مشتری‌ها',
];
