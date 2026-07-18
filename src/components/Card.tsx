import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Glass is chrome-only. Use it for elevated, low-count surfaces —
   *  never for a card that repeats down a list. See roadmap §0.1. */
  glass?: boolean;
  flush?: boolean;
  children: ReactNode;
}

export function Card({
  glass = false,
  flush = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <section
      className={[
        glass ? 'vg-glass rounded-(--radius-lg)' : 'vg-panel',
        flush ? '' : 'p-4 sm:p-5',
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </section>
  );
}

export interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  children: ReactNode;
  action?: ReactNode;
}

export function CardTitle({
  children,
  action,
  className = '',
  ...rest
}: CardTitleProps) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className={`vg-card-title mb-0 ${className}`} {...rest}>
        {children}
      </h2>
      {action}
    </div>
  );
}
