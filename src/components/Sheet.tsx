import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '@/components/icons';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  ariaLabel?: string;
  /** Bottom sheet on mobile either way; `side` docks to the inline edge on
   *  desktop, `center` becomes a centered modal. */
  placement?: 'side' | 'center';
  children: ReactNode;
  footer?: ReactNode;
}

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function Sheet({
  open,
  onClose,
  title,
  ariaLabel,
  placement = 'side',
  children,
  footer,
}: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreTo = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    restoreTo.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    panel?.querySelector<HTMLElement>(FOCUSABLE)?.focus();

    // Scroll-lock the page behind the sheet, restoring whatever overflow the
    // document already had rather than assuming it was visible.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;

      // Focus trap: a sheet the keyboard can tab out of is a sheet that
      // silently strands screen-reader users behind an inert backdrop.
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      restoreTo.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const panelPlacement =
    placement === 'center'
      ? 'sm:max-w-lg sm:rounded-(--radius-lg)'
      : 'sm:ms-auto sm:h-dvh sm:max-w-md sm:rounded-none sm:rounded-s-(--radius-lg)';

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : ariaLabel}
    >
      <button
        type="button"
        aria-label="بستن"
        onClick={onClose}
        className="absolute inset-0 animate-[vg-fade_var(--duration-base)_var(--ease)] bg-(--color-backdrop)"
      />
      <div
        ref={panelRef}
        className={`vg-glass relative flex max-h-[92dvh] w-full flex-col animate-[vg-sheet-up_var(--duration-base)_var(--ease)] rounded-t-(--radius-lg) ${panelPlacement}`}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-(--color-hair) px-4 py-3">
          {title ? (
            <h2 id={titleId} className="text-base">
              {title}
            </h2>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="grid size-8 place-items-center rounded-(--radius-sm) text-(--color-text-soft) transition-colors duration-(--duration-fast) hover:bg-(--color-surface-hover) hover:text-(--color-text)"
          >
            <CloseIcon />
          </button>
        </header>

        {/* The footer carries the safe-area inset when there is one. Without a
            footer this body is the last element, so it has to carry it itself —
            otherwise its final row sits under the iPhone home indicator once
            viewport-fit=cover makes the inset non-zero. */}
        <div
          className={`min-h-0 flex-1 overflow-y-auto px-4 py-4 ${
            footer ? '' : 'pb-[max(1rem,env(safe-area-inset-bottom))]'
          }`}
        >
          {children}
        </div>

        {footer && (
          <footer className="shrink-0 border-t border-(--color-hair) px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}
