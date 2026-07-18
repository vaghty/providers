import { lazy, Suspense, type ComponentType } from 'react';
import { Redirect, Route, Switch } from 'wouter';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ToastProvider } from '@/components/Toast';
import { SessionProvider, useSession } from '@/auth/session';
import { RequireAuth } from '@/auth/RequireAuth';
import { AppShell } from '@/components/layout/AppShell';
import { Spinner } from '@/components/Spinner';
import { LoginPage } from '@/features/auth/LoginPage';
import { Placeholder } from '@/app/Placeholder';

// Statically false in production, so Rollup drops the gallery chunk entirely.
const Gallery = import.meta.env.DEV
  ? lazy(() => import('@/dev/Gallery').then((m) => ({ default: m.Gallery })))
  : null;

function RouteFallback() {
  return (
    <div className="grid min-h-[50dvh] place-items-center">
      <Spinner size={1.75} />
    </div>
  );
}

/** Wraps an authenticated page in the guard and the shell. */
function shell(Page: ComponentType) {
  return function ShelledRoute() {
    return (
      <RequireAuth>
        <AppShell>
          <Suspense fallback={<RouteFallback />}>
            <Page />
          </Suspense>
        </AppShell>
      </RequireAuth>
    );
  };
}

/** Placeholders for phases not yet built. Each names its roadmap phase so an
 *  unfinished screen is self-documenting rather than mysteriously blank. */
const Home = shell(() => <Placeholder title="خانه" phase="فاز ۴" />);
const Calendar = shell(() => <Placeholder title="تقویم" phase="فاز ۴" />);
const Bookings = shell(() => <Placeholder title="نوبت‌ها" phase="فاز ۵" />);
const Clients = shell(() => <Placeholder title="مشتری‌ها" phase="فاز ۸" />);
const Services = shell(() => <Placeholder title="خدمات" phase="فاز ۶" />);
const Schedule = shell(() => <Placeholder title="ساعات کاری" phase="فاز ۶" />);
const Stats = shell(() => <Placeholder title="آمار" phase="فاز ۷" />);
const Earnings = shell(() => <Placeholder title="درآمد" phase="فاز ۹" />);
const Profile = shell(() => <Placeholder title="پروفایل" phase="فاز ۱۰" />);
const Settings = shell(() => <Placeholder title="تنظیمات" phase="فاز ۱۰" />);
const Onboarding = shell(() => <Placeholder title="راه‌اندازی" phase="فاز ۳" />);

/** Sends an already-signed-in provider away from /login. */
function LoginRoute() {
  const { status } = useSession();
  if (status === 'restoring') return <RouteFallback />;
  if (status === 'authenticated') return <Redirect to="/" replace />;
  return <LoginPage />;
}

function Routes() {
  return (
    <Switch>
      <Route path="/login" component={LoginRoute} />
      {Gallery && <Route path="/dev/gallery" component={Gallery} />}

      <Route path="/" component={Home} />
      <Route path="/onboarding" component={Onboarding} />
      <Route path="/calendar" component={Calendar} />
      <Route path="/bookings" component={Bookings} />
      <Route path="/bookings/:id" component={Bookings} />
      <Route path="/clients" component={Clients} />
      <Route path="/clients/:id" component={Clients} />
      <Route path="/services" component={Services} />
      <Route path="/schedule" component={Schedule} />
      <Route path="/stats" component={Stats} />
      <Route path="/earnings" component={Earnings} />
      <Route path="/profile" component={Profile} />
      <Route path="/settings" component={Settings} />

      <Route>
        <div className="grid min-h-dvh place-items-center p-6 text-center">
          <div>
            <h1>صفحه پیدا نشد</h1>
            <p className="mt-2 text-sm text-(--color-text-soft)">
              نشانی واردشده در پنل وجود ندارد.
            </p>
          </div>
        </div>
      </Route>
    </Switch>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <SessionProvider>
        <ToastProvider>
          <Suspense fallback={<RouteFallback />}>
            <Routes />
          </Suspense>
        </ToastProvider>
      </SessionProvider>
    </ErrorBoundary>
  );
}
