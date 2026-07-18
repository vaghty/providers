import {
  createContext,
  use,
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertIcon, CheckIcon, InfoIcon } from '@/components/icons';

export type ToastTone = 'success' | 'error' | 'info';

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastApi {
  show: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const DURATION_MS = 3_800;

/** The clients app deliberately skipped a toast context — it had few write
 *  actions. This app is almost entirely write actions, so the context earns
 *  its keep rather than threading a callback through every screen. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(0);

  const show = useCallback((message: string, tone: ToastTone = 'success') => {
    if (timeout.current) clearTimeout(timeout.current);
    nextId.current += 1;
    setToast({ id: nextId.current, message, tone });
    timeout.current = setTimeout(() => setToast(null), DURATION_MS);
  }, []);

  const api = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext value={api}>
      {children}
      {toast &&
        createPortal(
          <div
            // Errors interrupt; successes wait their turn.
            role={toast.tone === 'error' ? 'alert' : 'status'}
            aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
            key={toast.id}
            className="vg-glass fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold animate-[vg-sheet-up_var(--duration-base)_var(--ease)]"
            style={{
              color:
                toast.tone === 'error'
                  ? 'var(--color-danger)'
                  : toast.tone === 'success'
                    ? 'var(--color-success)'
                    : 'var(--color-text)',
            }}
          >
            {toast.tone === 'error' ? (
              <AlertIcon />
            ) : toast.tone === 'success' ? (
              <CheckIcon />
            ) : (
              <InfoIcon />
            )}
            {toast.message}
          </div>,
          document.body,
        )}
    </ToastContext>
  );
}

export function useToast(): ToastApi {
  const api = use(ToastContext);
  if (!api) throw new Error('useToast must be used inside a ToastProvider');
  return api;
}
