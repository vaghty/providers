/**
 * GENERATED FILE — DO NOT EDIT.
 *
 * Stat, from the Vaghty Token Standard. Written by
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

interface StatProps {
  label: ReactNode;
  value: ReactNode;
  tone?: 'neutral' | 'accent' | 'positive' | 'negative';
  /** A secondary line under the value — a delta, a period, a caveat. */
  meta?: ReactNode;
  className?: string;
}

const TONE = {
  neutral: '',
  accent: 'vg-stat--accent',
  positive: 'vg-stat--positive',
  negative: 'vg-stat--negative',
} as const;

/**
 * One hard number with its label. The number carries the claim, so it is set
 * at display scale with tabular figures and the label stays quiet underneath.
 *
 * Tone is never the only signal: a negative delta says so in its text too,
 * because roughly one man in twelve cannot separate the red from the green.
 */
export function Stat({ label, value, tone = 'neutral', meta, className }: StatProps) {
  return (
    <div className={cx('vg-stat', TONE[tone], className)}>
      <span className="vg-stat__value">{value}</span>
      <span className="vg-stat__label">{label}</span>
      {meta && <span className="vg-stat__meta">{meta}</span>}
    </div>
  );
}

/** Responsive grid for a row of Stats. */
export function StatGrid({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cx('vg-stats', className)}>{children}</div>;
}
