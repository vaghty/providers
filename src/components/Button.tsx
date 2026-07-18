import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Spinner } from '@/components/Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  loading?: boolean;
  /** Leading icon. Rendered at the start of the reading direction. */
  icon?: ReactNode;
  className?: string;
  children?: ReactNode;
}

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    'bg-(--color-accent) text-(--color-accent-ink) hover:bg-(--color-accent-hover) border border-transparent',
  secondary:
    'bg-(--color-surface) text-(--color-text) border border-(--color-border) hover:bg-(--color-surface-hover)',
  ghost:
    'bg-transparent text-(--color-text-soft) border border-transparent hover:bg-(--color-surface-hover) hover:text-(--color-text)',
  danger:
    'bg-(--color-danger-bg) text-(--color-danger) border border-transparent hover:bg-(--color-danger) hover:text-white',
};

const SIZE: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-(--radius-sm)',
  md: 'h-10 px-4 text-sm gap-2 rounded-(--radius-md)',
  lg: 'h-12 px-5 text-base gap-2 rounded-(--radius-md)',
};

export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  loading = false,
  icon,
  disabled,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      // A loading button stays focusable but rejects activation — disabling it
      // outright would drop keyboard focus mid-submit and strand the user.
      aria-busy={loading || undefined}
      disabled={disabled ?? loading}
      className={[
        'inline-flex shrink-0 items-center justify-center font-bold',
        'transition-colors duration-(--duration-fast) ease-(--ease)',
        'disabled:cursor-not-allowed disabled:opacity-50',
        VARIANT[variant],
        SIZE[size],
        block ? 'w-full' : '',
        className,
      ].join(' ')}
      {...rest}
    >
      {loading ? (
        <Spinner size={size === 'sm' ? 0.9 : 1.1} />
      ) : (
        icon && <span className="grid place-items-center">{icon}</span>
      )}
      {children}
    </button>
  );
}
