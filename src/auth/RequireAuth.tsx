import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'wouter';
import { useSession } from '@/auth/session';
import { Spinner } from '@/components/Spinner';

/**
 * Gate for every authenticated route. Authentication only.
 *
 * It deliberately does *not* redirect on an incomplete profile. It used to,
 * and that made onboarding a trap: every route bounced to the wizard, so a
 * provider who skipped a step could never reach the pages that would have let
 * them finish it. First-run routing now happens once at the root (see
 * `RootRoute`), and an incomplete profile is surfaced as a dismissible banner
 * in the shell rather than as a redirect.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (status === 'anonymous') navigate('/login', { replace: true });
  }, [status, navigate]);

  if (status !== 'authenticated') {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner size={2} label="در حال بارگذاری پنل" />
      </div>
    );
  }

  return <>{children}</>;
}
