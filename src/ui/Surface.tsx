/**
 * GENERATED FILE — DO NOT EDIT.
 *
 * Surface and Card, from the Vaghty Token Standard. Written by
 * `node tools/ds-sync.mjs` from tools/ds/components.mjs, identically into
 * customers/src/ui/ and providers/src/ui/. A hand-edit here is caught by
 * `yarn lint:tokens`.
 *
 * To change it, change tools/ds/components.mjs — the change then lands in
 * both apps at once, which is the point. For a one-off local adjustment,
 * pass `className`.
 */

import type {
  CSSProperties,
  ElementType,
  HTMLAttributes,
  ReactNode,
} from 'react';
import { cx } from '@/ui/cx';

export type SurfaceLevel = 'flat' | 'default' | 'raised' | 'sunken' | 'accent';

const LEVEL: Record<SurfaceLevel, string> = {
  flat: 'vg-surface--flat',
  default: '',
  raised: 'vg-surface--raised',
  sunken: 'vg-surface--sunken',
  accent: 'vg-surface--accent',
};

interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  level?: SurfaceLevel;
  /** Apply the standard responsive padding. */
  pad?: boolean;
  /** Element to render. Defaults to a div — pick a landmark where one fits. */
  as?: ElementType;
  children: ReactNode;
}

/**
 * A bare surface: border, fill, lighting, elevation. Use it when the content
 * needs its own layout; use `Card` when it wants the standard vertical
 * rhythm.
 *
 * Never skip a level. A panel on a card on the page is 0 → 1 → 2; skipping
 * one breaks the depth read for everyone, not only for people who could name
 * why.
 */
export function Surface({
  level = 'default',
  pad = false,
  as: Tag = 'div',
  className,
  children,
  ...rest
}: SurfaceProps) {
  return (
    <Tag
      className={cx('vg-surface', LEVEL[level], pad && 'vg-surface--pad', className)}
      {...rest}
    >
      {children}
    </Tag>
  );
}

interface CardProps extends HTMLAttributes<HTMLElement> {
  /**
   * The whole card is a target. Adds the hover lift, the pointer cursor and
   * the focus ring.
   *
   * A card that navigates should be rendered `as="button"` or wrap a link —
   * this prop styles it, it does not make it operable, and a div with an
   * onClick is not reachable by keyboard.
   */
  interactive?: boolean;
  /** Tighter padding, for dense lists. */
  dense?: boolean;
  /**
   * The one card on the screen that matters most — the next appointment, the
   * amount due, the action being asked for.
   *
   * Strictly one per view. The accent surface works by being the only lit
   * object in the frame; a second one halves the value of the first, and a
   * third means the screen has no focus at all.
   */
  accent?: boolean;
  /**
   * Entrance stagger in seconds. Omit for no entrance.
   *
   * A stagger is what turns several cards arriving at once from a flash into
   * a sequence the eye can follow, so it is worth the prop — but it is opt-in
   * because a card that appears in response to a tap should be there
   * immediately, not 140ms later.
   */
  delay?: number;
  /** Drop the padding so media can run edge to edge. */
  flush?: boolean;
  as?: ElementType;
  children: ReactNode;
}

/**
 * The workhorse container: a surface plus a strict internal rhythm, so cards
 * across every screen in both apps agree on their spacing without any screen
 * having to decide.
 */
export function Card({
  interactive = false,
  dense = false,
  accent = false,
  delay,
  flush = false,
  as: Tag = 'div',
  className,
  style,
  children,
  ...rest
}: CardProps) {
  return (
    <Tag
      className={cx(
        'vg-card',
        interactive && 'vg-card--interactive',
        dense && 'vg-card--pad-sm',
        accent && 'vg-card--accent',
        flush && 'vg-card--flush',
        delay !== undefined && 'vg-rise',
        className,
      )}
      style={
        delay === undefined
          ? style
          : ({ ...style, '--rise-delay': `${delay}s` } as CSSProperties)
      }
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * The card's name. A heading, so the page has a real outline.
 *
 * `action` is a trailing slot for the one control that belongs to this card —
 * an edit link, an overflow menu. It sits outside the heading element so the
 * accessible name of the section stays the title alone; a button folded into
 * the `<h2>` makes the heading announce as "Services Edit".
 */
export function CardTitle({
  as: Tag = 'h2',
  action,
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLHeadingElement> & {
  as?: ElementType;
  action?: ReactNode;
  children: ReactNode;
}) {
  const heading = (
    <Tag className={cx('vg-card__title', className)} {...rest}>
      {children}
    </Tag>
  );

  if (!action) return heading;

  return (
    <div className="flex items-center justify-between gap-3">
      {heading}
      {action}
    </div>
  );
}

/**
 * The quiet all-caps label above a group. Distinct from CardTitle: a title
 * names a thing, an eyebrow labels a region — so this one is a <p>, not a
 * heading, and does not enter the document outline.
 */
export function CardEyebrow({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLParagraphElement> & { children: ReactNode }) {
  return (
    <p className={cx('vg-card__eyebrow', className)} {...rest}>
      {children}
    </p>
  );
}

export function CardFooter({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={cx('vg-card__footer', className)} {...rest}>
      {children}
    </div>
  );
}
