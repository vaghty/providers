/**
 * GENERATED FILE — DO NOT EDIT.
 *
 * Tabs, from the Vaghty Token Standard. Written by
 * `node tools/ds-sync.mjs` from tools/ds/components.mjs, identically into
 * customers/src/ui/ and providers/src/ui/. A hand-edit here is caught by
 * `yarn lint:tokens`.
 *
 * To change it, change tools/ds/components.mjs — the change then lands in
 * both apps at once, which is the point. For a one-off local adjustment,
 * pass `className`.
 */

import { cx } from '@/ui/cx';

export interface TabItem<T extends string> {
  value: T;
  label: string;
  /** Optional count shown after the label — unread, pending, etc. */
  badge?: number;
}

interface TabsProps<T extends string> {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Names the group for assistive tech. Required — an unnamed tablist is a
   *  row of unrelated buttons to a screen-reader user. */
  label: string;
  className?: string;
}

/**
 * A real ARIA tablist: a raised pill inside a recessed track.
 *
 * Keyboard behaviour follows the APG — arrow keys move between tabs and
 * wrap, Home/End jump to the ends. Without it the control is a row of
 * buttons that merely looks like tabs, and a keyboard user has to tab
 * through every option to reach the last one.
 *
 * Selection is carried by surface AND weight AND `aria-selected`, never by
 * the accent alone.
 */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: TabsProps<T>) {
  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const index = items.findIndex((item) => item.value === value);
    if (index === -1) return;

    // The document is RTL, so ArrowLeft advances and ArrowRight goes back.
    // Reading the computed direction rather than assuming it keeps this
    // correct if a surface is ever rendered LTR.
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = rtl ? 'ArrowRight' : 'ArrowLeft';

    let next: number | null = null;
    if (event.key === forward) next = (index + 1) % items.length;
    else if (event.key === backward) next = (index - 1 + items.length) % items.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;

    if (next === null) return;
    const target = items[next];
    if (!target) return;
    event.preventDefault();
    onChange(target.value);
  }

  return (
    <div role="tablist" aria-label={label} className={cx('vg-tabs', className)} onKeyDown={onKeyDown}>
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={selected}
            // Roving tabindex: only the selected tab is in the tab order, so
            // Tab moves past the whole group rather than through every option.
            tabIndex={selected ? 0 : -1}
            className="vg-tab"
            onClick={() => onChange(item.value)}
          >
            {item.label}
            {item.badge !== undefined && item.badge > 0 && (
              <span className="vg-tab__badge"> ({item.badge})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
