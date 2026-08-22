/**
 * GENERATED FILE — DO NOT EDIT.
 * 
 * Written by `node tools/brand-sync.mjs` from tools/brand/mark-paths.json, which is
 * the single source for the وقتی mark across the landing site, both apps and
 * the admin panel. Edit the JSON and re-run the script; a hand-edit here is
 * caught by `yarn lint:tokens` (which runs this script with --check).
 */

/** Shortest time the loader stays up once shown, so it reads as intentional. */
const MIN_VISIBLE = 420;

/**
 * Retires the first-load overlay that `index.html` painted before this bundle
 * existed.
 *
 * Two behaviours worth keeping:
 *
 * **It can skip the wait entirely.** A splash is only honest when there is a
 * real wait to cover. On a warm cache the font is already resolved and the app
 * is mounted, so manufacturing half a second of loader would cost LCP for
 * nothing. In that case it retires on the next frame.
 *
 * **It waits on fonts when it does wait.** Vazirmatn arriving mid-render
 * re-measures every line of Persian text, which is visible as a jump. Holding
 * the overlay until the face settles buys a clean first paint instead.
 *
 * The overlay is removed from the DOM after its transition rather than just
 * hidden: it is `position: fixed; inset: 0`, so leaving it in place keeps a
 * full-viewport element above the app forever if the `pointer-events` rule
 * ever regresses.
 */
export function retireSplash() {
  const splash = document.querySelector<HTMLElement>('[data-splash]');
  if (!splash) return;

  const began = performance.now();
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;

  const remove = () => {
    splash.setAttribute('data-done', 'true');
    // 420ms is the transition in brand.css; the extra margin covers a frame
    // budget overrun rather than cutting the fade off mid-way.
    window.setTimeout(() => splash.remove(), 600);
  };

  const finish = () => {
    // Only hold for the minimum if the loader was actually on screen long
    // enough to be perceived; otherwise it would flash.
    const remaining = Math.max(0, MIN_VISIBLE - (performance.now() - began));
    if (remaining === 0) requestAnimationFrame(remove);
    else window.setTimeout(remove, remaining);
  };

  // Warm path: everything is already here, so don't invent a delay.
  if (fonts?.status === 'loaded') {
    requestAnimationFrame(remove);
    return;
  }

  // `fonts.ready` is a Promise, so testing it as a boolean is always true and
  // is a lint error besides. What is actually being asked is whether the
  // FontFaceSet exists at all — it does not in every browser this app targets.
  if (fonts) fonts.ready.then(finish).catch(finish);
  else finish();

  // Backstop regardless of what any of the above does. A font that never
  // resolves must not hold the product hostage.
  window.setTimeout(finish, 2000);
}
