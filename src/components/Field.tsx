import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { useId } from 'react';

const CONTROL = [
  'w-full bg-(--color-surface) text-(--color-text)',
  'border border-(--color-border) rounded-(--radius-md)',
  'px-3 transition-colors duration-(--duration-fast) ease-(--ease)',
  'placeholder:text-(--color-text-faint)',
  'hover:border-(--color-accent)/40',
  'disabled:opacity-55 disabled:cursor-not-allowed',
  'aria-invalid:border-(--color-danger)',
].join(' ');

interface FieldShellProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor: string;
  children: ReactNode;
}

function FieldShell({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
}: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-bold">
        {label}
        {required && (
          <span className="text-(--color-danger)" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {/* Errors are announced, hints are not — a hint re-read on every
          keystroke is noise in a screen reader. */}
      {error ? (
        <p
          id={`${htmlFor}-error`}
          role="alert"
          className="text-xs text-(--color-danger)"
        >
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${htmlFor}-hint`} className="text-xs text-(--color-text-soft)">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  hint?: string;
  error?: string;
  /** Trailing adornment — a unit, a clear button, a validity tick. */
  suffix?: ReactNode;
}

export function Input({
  label,
  hint,
  error,
  suffix,
  className = '',
  ...rest
}: InputProps) {
  const id = useId();
  return (
    <FieldShell
      label={label}
      hint={hint}
      error={error}
      required={rest.required}
      htmlFor={id}
    >
      <div className="relative flex items-center">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`${CONTROL} h-10 ${suffix ? 'pe-16' : ''} ${className}`}
          {...rest}
        />
        {suffix && (
          <span className="pointer-events-none absolute end-3 text-xs text-(--color-text-soft)">
            {suffix}
          </span>
        )}
      </div>
    </FieldShell>
  );
}

export interface TextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string;
  hint?: string;
  error?: string;
}

export function Textarea({
  label,
  hint,
  error,
  className = '',
  rows = 4,
  ...rest
}: TextareaProps) {
  const id = useId();
  return (
    <FieldShell
      label={label}
      hint={hint}
      error={error}
      required={rest.required}
      htmlFor={id}
    >
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={`${CONTROL} resize-y py-2 leading-relaxed ${className}`}
        {...rest}
      />
    </FieldShell>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'children'> {
  label: string;
  hint?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export function Select({
  label,
  hint,
  error,
  options,
  placeholder,
  className = '',
  ...rest
}: SelectProps) {
  const id = useId();
  return (
    <FieldShell
      label={label}
      hint={hint}
      error={error}
      required={rest.required}
      htmlFor={id}
    >
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={`${CONTROL} h-10 appearance-none ${className}`}
        {...rest}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export interface ToggleProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}

export function Toggle({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: ToggleProps) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="flex flex-col gap-0.5">
        <label htmlFor={id} className="text-sm font-bold">
          {label}
        </label>
        {hint && <span className="text-xs text-(--color-text-soft)">{hint}</span>}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="relative h-6 w-11 shrink-0 rounded-full border border-(--color-border) transition-colors duration-(--duration-fast) ease-(--ease) aria-checked:border-transparent aria-checked:bg-(--color-accent) disabled:cursor-not-allowed disabled:opacity-50"
        style={{ background: checked ? undefined : 'var(--color-inactive-bg)' }}
      >
        {/* Travels toward the start edge in RTL, which reads as "on". */}
        <span
          className="absolute top-0.5 size-4.5 rounded-full bg-white shadow-sm transition-[inset-inline-start] duration-(--duration-fast) ease-(--ease)"
          style={{ insetInlineStart: checked ? '1.5rem' : '0.125rem' }}
        />
      </button>
    </div>
  );
}
