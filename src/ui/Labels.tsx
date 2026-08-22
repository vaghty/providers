/**
 * GENERATED FILE — DO NOT EDIT.
 *
 * Tag, Chip and IconPlate, from the Vaghty Token Standard. Written by
 * `node tools/ds-sync.mjs` from tools/ds/components.mjs, identically into
 * customers/src/ui/ and providers/src/ui/. A hand-edit here is caught by
 * `yarn lint:tokens`.
 *
 * To change it, change tools/ds/components.mjs — the change then lands in
 * both apps at once, which is the point. For a one-off local adjustment,
 * pass `className`.
 */

import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '@/ui/cx';

export type Tone = 'neutral' | 'accent' | 'positive' | 'negative';

const TAG_TONE: Record<Tone, string> = {
  neutral: '',
  accent: 'vg-tag--accent',
  positive: 'vg-tag--positive',
  negative: 'vg-tag--negative',
};

interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  /**
   * An icon or glyph rendered before the label.
   *
   * Not optional in spirit: status is never communicated by colour alone in
   * this system, so a tone other than `neutral` should carry a shape too.
   */
  icon?: ReactNode;
  children: ReactNode;
}

/** A small status label. Reads as metadata, never as an action. */
export function Tag({ tone = 'neutral', icon, className, children, ...rest }: TagProps) {
  return (
    <span className={cx('vg-tag', TAG_TONE[tone], className)} {...rest}>
      {icon}
      {children}
    </span>
  );
}

/** A larger label, sized for a filter row or a removable selection. */
export function Chip({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & { children: ReactNode }) {
  return (
    <span className={cx('vg-chip', className)} {...rest}>
      {children}
    </span>
  );
}

interface IconPlateProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'neutral' | 'accent';
  size?: 'sm' | 'md';
  children: ReactNode;
}

/**
 * One container for every line icon, so icons across the product sit at one
 * size on one background instead of each screen picking its own.
 */
export function IconPlate({
  tone = 'neutral',
  size = 'md',
  className,
  children,
  ...rest
}: IconPlateProps) {
  return (
    <span
      className={cx(
        'vg-icon-plate',
        tone === 'accent' && 'vg-icon-plate--accent',
        size === 'sm' && 'vg-icon-plate--sm',
        className,
      )}
      aria-hidden="true"
      {...rest}
    >
      {children}
    </span>
  );
}
