import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'wouter';
import { useSession } from '@/auth/session';
import { Spinner } from '@/components/Spinner';

/**
 * Gate for every authenticated route.
 *
 * Also routes a provider whose `profileComplete` is false into onboarding —
 * an incomplete provider has no services and no working hours, so every other
 * screen would render an empty state that tells them nothing about what to do.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, provider } = useSession();
  const [location, navigate] = useLocation();

  const needsOnboarding =
    status === 'authenticated' &&
    provider !== null &&
    !provider.profileComplete &&
    location !== '/onboarding';

  useEffect(() => {
    if (status === 'anonymous') {
      navigate('/login', { replace: true });
      return;
    }
    if (needsOnboarding) navigate('/onboarding', { replace: true });
  }, [status, needsOnboarding, navigate]);

  if (status !== 'authenticated' || needsOnboarding) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner size={2} label="در حال بارگذاری پنل" />
      </div>
    );
  }

  return <>{children}</>;
}
