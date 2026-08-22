/**
 * GENERATED FILE — DO NOT EDIT.
 *
 * Callout, from the Vaghty Token Standard. Written by
 * `node tools/ds-sync.mjs` from tools/ds/components.mjs, identically into
 * customers/src/ui/ and providers/src/ui/. A hand-edit here is caught by
 * `yarn lint:tokens`.
 *
 * To change it, change tools/ds/components.mjs — the change then lands in
 * both apps at once, which is the point. For a one-off local adjustment,
 * pass `className`.
 */

import type { ReactNode } from 'react';
import { cx } from '@/ui/cx';

interface CalloutProps {
  title?: ReactNode;
  tone?: 'neutral' | 'accent' | 'negative';
  children: ReactNode;
  className?: string;
}

const TONE = {
  neutral: '',
  accent: 'vg-callout--accent',
  negative: 'vg-callout--negative',
} as const;

/**
 * A bordered aside for context the reader needs but that is not part of the
 * main flow: a policy note, a caveat, a consequence.
 *
 * Deliberately less styled than a card so it never competes with one. The
 * negative tone gets `role="alert"` because that is the case where the
 * reader has to be told now rather than when they get there.
 */
export function Callout({ title, tone = 'neutral', children, className }: CalloutProps) {
  return (
    <div
      className={cx('vg-callout', TONE[tone], className)}
      role={tone === 'negative' ? 'alert' : undefined}
    >
      {title && <p className="vg-callout__title">{title}</p>}
      <div className="vg-callout__body">{children}</div>
    </div>
  );
}
