import type { ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  /** State the consequence in concrete terms — money, cancellation, data
   *  loss. "آیا مطمئن هستید؟" tells the provider nothing they didn't
   *  already know when they tapped. */
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'انصراف',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Sheet open={open} onClose={onCancel} title={title} placement="center">
      <div className="text-sm leading-relaxed text-(--color-text-soft)">
        {description}
      </div>
      <div className="mt-5 flex gap-2">
        <Button
          variant={destructive ? 'danger' : 'primary'}
          onClick={onConfirm}
          loading={loading}
          block
        >
          {confirmLabel}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={loading} block>
          {cancelLabel}
        </Button>
      </div>
    </Sheet>
  );
}
