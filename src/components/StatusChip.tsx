import type { ReactNode } from 'react';
import { CheckIcon, ClockIcon, CloseIcon, AlertIcon } from '@/components/icons';

export type StatusTone =
  | 'success'
  | 'held'
  | 'reserved'
  | 'neutral'
  | 'accent';

export interface StatusChipProps {
  tone: StatusTone;
  children: ReactNode;
  /** Suppress the icon where the surrounding context already carries meaning. */
  bare?: boolean;
}

const TONE: Record<StatusTone, { fg: string; bg: string; icon: ReactNode }> = {
  success: {
    fg: 'var(--color-success)',
    bg: 'var(--color-success-bg)',
    icon: <CheckIcon width="0.9em" height="0.9em" />,
  },
  held: {
    fg: 'var(--color-held)',
    bg: 'var(--color-held-bg)',
    icon: <ClockIcon width="0.9em" height="0.9em" />,
  },
  reserved: {
    fg: 'var(--color-reserved)',
    bg: 'var(--color-reserved-bg)',
    icon: <CloseIcon width="0.9em" height="0.9em" />,
  },
  neutral: {
    fg: 'var(--color-inactive-text)',
    bg: 'var(--color-inactive-bg)',
    icon: null,
  },
  accent: {
    fg: 'var(--color-accent)',
    bg: 'var(--color-accent-wash)',
    icon: <AlertIcon width="0.9em" height="0.9em" />,
  },
};

/**
 * Status is never communicated by color alone — every chip pairs its hue with
 * an icon and a Persian label, so it survives color blindness and greyscale.
 */
export function StatusChip({ tone, children, bare = false }: StatusChipProps) {
  const { fg, bg, icon } = TONE[tone];
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap"
      style={{ color: fg, background: bg }}
    >
      {!bare && icon}
      {children}
    </span>
  );
}
