export interface Segment<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  segments: Segment<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
}

export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  ariaLabel,
  size = 'md',
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex gap-0.5 rounded-(--radius-md) bg-(--color-surface-sunken) p-0.5"
    >
      {segments.map((segment) => {
        const selected = segment.value === value;
        return (
          <button
            key={segment.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(segment.value)}
            className={[
              'rounded-(--radius-sm) font-bold whitespace-nowrap',
              'transition-colors duration-(--duration-fast) ease-(--ease)',
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm',
              selected
                ? 'bg-(--color-surface) text-(--color-text) shadow-(--shadow-card)'
                : 'text-(--color-text-soft) hover:text-(--color-text)',
            ].join(' ')}
          >
            {segment.label}
          </button>
        );
      })}
    </div>
  );
}
