/**
 * GENERATED FILE — DO NOT EDIT.
 *
 * Field, Input, Select and Textarea, from the Vaghty Token Standard. Written by
 * `node tools/ds-sync.mjs` from tools/ds/components.mjs, identically into
 * customers/src/ui/ and providers/src/ui/. A hand-edit here is caught by
 * `yarn lint:tokens`.
 *
 * To change it, change tools/ds/components.mjs — the change then lands in
 * both apps at once, which is the point. For a one-off local adjustment,
 * pass `className`.
 */

import { useId } from 'react';
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { cx } from '@/ui/cx';

interface FieldProps {
  label: ReactNode;
  /** Guidance shown before the user has done anything wrong. */
  hint?: ReactNode;
  /**
   * Validation message. Its presence is what puts the field in its invalid
   * state — there is no separate `invalid` prop, because the two could then
   * disagree and produce a red field with no reason given.
   */
  error?: ReactNode;
  /**
   * Renders the control. Receives the ids to wire up, so the label, hint and
   * error are associated for assistive tech without every call site
   * remembering to do it.
   */
  children: (props: {
    id: string;
    'aria-describedby': string | undefined;
    'aria-invalid': true | undefined;
  }) => ReactNode;
  className?: string;
}

/**
 * Label + control + hint/error, with the ARIA wiring done once.
 *
 * The render-prop shape exists because that wiring is the part everyone
 * skips: an error message that is not referenced by `aria-describedby` is
 * invisible to a screen-reader user, who then hears only that the field is
 * invalid and not why.
 */
export function Field({ label, hint, error, children, className }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  // Both, when both are present — describedby takes a list.
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cx('vg-field', Boolean(error) && 'vg-field--invalid', className)}>
      <label className="vg-field__label" htmlFor={id}>
        {label}
      </label>
      {children({
        id,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
      })}
      {hint && (
        <p className="vg-field__hint" id={hintId}>
          {hint}
        </p>
      )}
      {/* role="alert" so a validation failure is announced when it appears,
          not only when the field is next focused. */}
      {error && (
        <p className="vg-field__error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx('vg-input', className)} {...rest} />;
}

export function Select({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx('vg-select', className)} {...rest} />;
}

export function Textarea({
  className,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx('vg-textarea', className)} {...rest} />;
}
