/**
 * GENERATED FILE — DO NOT EDIT.
 *
 * Button, from the Vaghty Token Standard. Written by
 * `node tools/ds-sync.mjs` from tools/ds/components.mjs, identically into
 * customers/src/ui/ and providers/src/ui/. A hand-edit here is caught by
 * `yarn lint:tokens`.
 *
 * To change it, change tools/ds/components.mjs — the change then lands in
 * both apps at once, which is the point. For a one-off local adjustment,
 * pass `className`.
 */

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '@/ui/cx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'vg-btn--primary',
  secondary: 'vg-btn--secondary',
  ghost: 'vg-btn--ghost',
  danger: 'vg-btn--danger',
};

const SIZE: Record<ButtonSize, string> = {
  sm: 'vg-btn--sm',
  md: '',
  lg: 'vg-btn--lg',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Stretch to the full width of the container. */
  block?: boolean;
  /**
   * An action is in flight. The button keeps its fill — it is still the
   * primary action — but stops accepting a second press.
   *
   * Distinct from `disabled`, and the distinction matters: a disabled
   * submit button is removed from the tab order, so a keyboard user who
   * pressed Enter loses their place. `busy` keeps focus where it was and
   * announces the change through `aria-busy`.
   */
  busy?: boolean;
  /**
   * Leading icon, rendered at the start of the reading direction.
   *
   * Replaced by the busy indicator while `busy` is set, so the button does
   * not change width mid-submit — a button that grows as it starts working
   * shifts everything beside it at exactly the moment the user is watching it.
   */
  icon?: ReactNode;
  children?: ReactNode;
}

/**
 * The button. Six states — rest, hover, active, focus-visible, disabled and
 * busy — all defined in the `.vg-btn` recipe rather than here, so they are
 * identical everywhere a button appears in either app.
 *
 * `type` defaults to "button". The HTML default is "submit", which inside a
 * form makes every unmarked button submit it — a bug that only shows up once
 * a second button is added to a form that had one.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  busy = false,
  icon,
  className,
  type = 'button',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx('vg-btn', VARIANT[variant], SIZE[size], block && 'vg-btn--block', className)}
      disabled={disabled}
      data-busy={busy || undefined}
      aria-busy={busy || undefined}
      {...rest}
    >
      {busy ? (
        <span className="vg-btn__spinner" aria-hidden="true" />
      ) : (
        icon && <span className="vg-btn__icon">{icon}</span>
      )}
      {children}
    </button>
  );
}
