import type { ReactNode } from 'react';
import { Button } from '@/components/Button';
import { AlertIcon } from '@/components/icons';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      {icon && (
        <span className="mb-1 grid size-12 place-items-center rounded-full bg-(--color-surface-sunken) text-(--color-text-soft) [&>svg]:size-6">
          {icon}
        </span>
      )}
      <h3>{title}</h3>
      {description && (
        <p className="max-w-sm text-sm text-(--color-text-soft)">{description}</p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

/** Every fetch surface in this app gets one of these. A failed request that
 *  renders nothing is indistinguishable from an empty result. */
export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel = 'تلاش دوباره',
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-2 px-6 py-12 text-center"
    >
      <span className="mb-1 grid size-12 place-items-center rounded-full bg-(--color-danger-bg) text-(--color-danger) [&>svg]:size-6">
        <AlertIcon />
      </span>
      <h3>{title}</h3>
      {description && (
        <p className="max-w-sm text-sm text-(--color-text-soft)">{description}</p>
      )}
      {onRetry && (
        <div className="mt-3">
          <Button variant="secondary" onClick={onRetry}>
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
