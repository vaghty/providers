export interface SpinnerProps {
  /** Diameter in rem. */
  size?: number;
  label?: string;
  className?: string;
}

export function Spinner({ size = 1.25, label, className = '' }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label ?? 'در حال بارگذاری'}
      className={`inline-block shrink-0 animate-[vg-spin_0.7s_linear_infinite] rounded-full border-2 border-current border-t-transparent align-middle ${className}`}
      style={{ width: `${size}rem`, height: `${size}rem` }}
    />
  );
}
