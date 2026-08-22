/**
 * GENERATED FILE — DO NOT EDIT.
 * 
 * Written by `node tools/brand-sync.mjs` from tools/brand/mark-paths.json, which is
 * the single source for the وقتی mark across the landing site, both apps and
 * the admin panel. Edit the JSON and re-run the script; a hand-edit here is
 * caught by `yarn lint:tokens` (which runs this script with --check).
 */

import { useId } from 'react';
import type { CSSProperties } from 'react';

interface BrandLoaderProps {
  /** Edge length in px. Matches the landing site's `--loader-size`. */
  size?: number;
  /** Announced to assistive tech. Omit inside a region that already has one. */
  label?: string;
  className?: string;
}

/**
 * The mark, animated: the two dots pulse in sequence while a band of accent
 * light sweeps up through the letterform, and the whole mark breathes.
 *
 * Three things here are load-bearing and easy to break:
 *
 * 1. **The paths are inlined, not `<use>`d.** CSS cannot reach into a `<use>`
 *    shadow tree, so the dots and the sweep could not be animated separately.
 * 2. **The gradient stop colours are set in CSS, not on the element.** A
 *    `stop-color="var(--x)"` presentation attribute does not resolve and
 *    renders black — silently, and only in the one place nobody screenshots.
 * 3. **The gradient and clip-path ids are per-instance.** Two loaders on one
 *    page with a shared id make the second one reference the first one's
 *    (possibly removed) def, which renders as an invisible sweep.
 *
 * All motion is opacity/transform only, and collapses under
 * `prefers-reduced-motion` via the duration tokens.
 */
export function BrandLoader({ size = 72, label, className }: BrandLoaderProps) {
  // Per-instance, so two loaders on one page never share a gradient or a clip
  // path — a shared id makes the second one reference the first one's
  // (possibly unmounted) def, which renders as an invisible sweep.
  //
  // React's generated ids contain ':', which is legal in a URL fragment but
  // is a pseudo-class introducer in a CSS selector. Stripping it costs
  // nothing and means the id is safe wherever it ends up being used.
  const id = `bl${useId().replace(/:/g, '')}`;

  return (
    <span
      className={['brand-loader', className ?? ''].filter(Boolean).join(' ')}
      style={{ '--loader-size': `${size}px` } as CSSProperties}
      role={label ? 'status' : undefined}
      aria-live={label ? 'polite' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {/* width/height are required, not decorative: an inline <svg> carrying
          only a viewBox has no intrinsic size, so before CSS arrives it
          expands to fill the viewport. */}
      <svg viewBox="235 246 554 508" width={size} height={size} focusable="false">
        <defs>
          <linearGradient id={`${id}-grad`} x1="0" y1="0" x2="0" y2="1">
            <stop className="brand-loader__stop--edge" offset="0%" />
            <stop className="brand-loader__stop--core" offset="50%" />
            <stop className="brand-loader__stop--edge" offset="100%" />
          </linearGradient>
          <clipPath id={`${id}-clip`}>
            <g transform="translate(0,1024) scale(0.1,-0.1)">
              <path d="M6611 7779 c-188 -22 -412 -111 -567 -226 -164 -123 -322 -319 -399 -500 -262 -609 -9 -1287 589 -1578 136 -66 258 -102 396 -117 58 -7 106 -12 108 -13 1 -1 -110 -206 -246 -456 -137 -250 -347 -634 -467 -854 -120 -220 -230 -418 -245 -440 -43 -62 -131 -140 -196 -173 -90 -45 -158 -62 -254 -62 -167 0 -280 49 -405 175 -77 78 -86 93 -239 380 -88 165 -281 525 -429 800 -148 275 -366 680 -484 900 -119 220 -319 593 -447 830 -227 422 -231 431 -230 487 1 71 38 138 103 183 l43 30 226 0 227 0 58 -30 c91 -45 139 -107 265 -343 l113 -210 82 62 c143 108 281 157 444 160 51 0 93 4 93 7 0 14 -264 507 -308 574 -123 192 -303 319 -541 383 -91 24 -111 26 -404 30 -198 2 -339 0 -394 -8 -338 -45 -624 -255 -731 -538 -23 -59 -26 -83 -26 -197 -1 -105 3 -140 18 -180 11 -27 86 -176 169 -330 82 -154 273 -512 424 -795 301 -562 625 -1167 680 -1270 20 -36 164 -303 320 -595 157 -291 304 -559 328 -595 237 -357 627 -572 1040 -573 268 0 464 57 676 198 189 126 315 278 469 565 62 114 272 497 640 1165 42 77 153 277 245 445 92 168 237 431 323 585 85 154 177 325 203 380 190 398 148 880 -107 1242 -70 98 -206 230 -305 296 -262 173 -547 242 -858 206z m304 -644 c198 -51 361 -208 419 -404 60 -201 4 -422 -143 -571 -107 -109 -227 -165 -374 -176 -336 -25 -627 246 -627 583 0 82 26 196 59 262 57 111 173 222 283 271 114 50 268 64 383 35z" />
            </g>
          </clipPath>
        </defs>

        <g transform="translate(0,1024) scale(0.1,-0.1)">
          <path className="brand-loader__body" d="M6611 7779 c-188 -22 -412 -111 -567 -226 -164 -123 -322 -319 -399 -500 -262 -609 -9 -1287 589 -1578 136 -66 258 -102 396 -117 58 -7 106 -12 108 -13 1 -1 -110 -206 -246 -456 -137 -250 -347 -634 -467 -854 -120 -220 -230 -418 -245 -440 -43 -62 -131 -140 -196 -173 -90 -45 -158 -62 -254 -62 -167 0 -280 49 -405 175 -77 78 -86 93 -239 380 -88 165 -281 525 -429 800 -148 275 -366 680 -484 900 -119 220 -319 593 -447 830 -227 422 -231 431 -230 487 1 71 38 138 103 183 l43 30 226 0 227 0 58 -30 c91 -45 139 -107 265 -343 l113 -210 82 62 c143 108 281 157 444 160 51 0 93 4 93 7 0 14 -264 507 -308 574 -123 192 -303 319 -541 383 -91 24 -111 26 -404 30 -198 2 -339 0 -394 -8 -338 -45 -624 -255 -731 -538 -23 -59 -26 -83 -26 -197 -1 -105 3 -140 18 -180 11 -27 86 -176 169 -330 82 -154 273 -512 424 -795 301 -562 625 -1167 680 -1270 20 -36 164 -303 320 -595 157 -291 304 -559 328 -595 237 -357 627 -572 1040 -573 268 0 464 57 676 198 189 126 315 278 469 565 62 114 272 497 640 1165 42 77 153 277 245 445 92 168 237 431 323 585 85 154 177 325 203 380 190 398 148 880 -107 1242 -70 98 -206 230 -305 296 -262 173 -547 242 -858 206z m304 -644 c198 -51 361 -208 419 -404 60 -201 4 -422 -143 -571 -107 -109 -227 -165 -374 -176 -336 -25 -627 246 -627 583 0 82 26 196 59 262 57 111 173 222 283 271 114 50 268 64 383 35z" />
          <path className="brand-loader__dot brand-loader__dot--1" d="M4568 6485 c-77 -21 -136 -55 -200 -114 -70 -64 -103 -112 -128 -186 -80 -232 26 -479 247 -582 68 -31 90 -37 174 -41 106 -5 178 10 261 55 58 32 157 133 187 190 72 142 67 331 -12 466 -34 58 -132 148 -193 177 -106 50 -234 63 -336 35z" />
          <path className="brand-loader__dot brand-loader__dot--2" d="M5190 5406 c-181 -51 -322 -206 -352 -388 -24 -148 32 -310 144 -413 260 -241 666 -138 778 196 18 53 21 81 18 169 -3 97 -6 111 -40 183 -81 169 -242 269 -433 266 -38 0 -90 -6 -115 -13z" />
        </g>

        <g clipPath={`url(#${id}-clip)`}>
          <rect
            className="brand-loader__sweep"
            x="235"
            y="246"
            width="554"
            height="508"
            fill={`url(#${id}-grad)`}
          />
        </g>
      </svg>
    </span>
  );
}
