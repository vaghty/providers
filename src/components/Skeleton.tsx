import type { CSSProperties } from 'react';

export interface SkeletonProps {
  className?: string;
  style?: CSSProperties;
  circle?: boolean;
}

/** Reserves exact dimensions so swapping in real content causes no layout
 *  shift — the CLS budget in providers/docs/roadmap.md §2.3 depends on it. */
export function Skeleton({ className = '', style, circle }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`vg-skeleton block ${circle ? 'rounded-full' : ''} ${className}`}
      style={style}
    />
  );
}
