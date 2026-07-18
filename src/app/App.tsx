import { lazy, Suspense, type ComponentType } from 'react';
import { Redirect, Route, Switch } from 'wouter';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ToastProvider } from '@/components/Toast';
import { SessionProvider, useSession } from '@/auth/session';
import { RequireAuth } from '@/auth/RequireAuth';
import { AppShell } from '@/components/layout/AppShell';
import { Spinner } from '@/components/Spinner';
import { LoginPage } from '@/features/auth/LoginPage';
import { LandingPage } from '@/features/landing/LandingPage';
import { HomePage } from '@/features/home/HomePage';
import { Placeholder } from '@/app/Placeholder';

// Statically false in production, so Rollup drops the gallery chunk entirely.
const Gallery = import.meta.env.DEV
  ? lazy(() => import('@/dev/Gallery').then((m) => ({ default: m.Gallery })))
  : null;

// Route-level splitting: the landing page and login are what an anonymous
// visitor loads, so nothing behind the auth wall belongs in the entry chunk.
const CalendarPage = lazy(() =>
  import('@/features/calendar/CalendarPage').then((m) => ({
    default: m.CalendarPage,
  })),
);
const ServicesPage = lazy(() =>
  import('@/features/services/ServicesPage').then((m) => ({
    default: m.ServicesPage,
  })),
);
const SchedulePage = lazy(() =>
  import('@/features/schedule/SchedulePage').then((m) => ({
    default: m.SchedulePage,
  })),
);
const OnboardingPage = lazy(() =>
  import('@/features/onboarding/OnboardingPage').then((m) => ({
    default: m.OnboardingPage,
  })),
);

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

const Home = shell(HomePage);
const Calendar = shell(CalendarPage);
const Services = shell(ServicesPage);
const Schedule = shell(SchedulePage);
const Onboarding = shell(OnboardingPage);

// Phases not yet built. Each names its roadmap phase so an unfinished screen
// is self-documenting rather than mysteriously blank.
const Bookings = shell(() => <Placeholder title="نوبت‌ها" phase="فاز ۵" />);
const Clients = shell(() => <Placeholder title="مشتری‌ها" phase="فاز ۸" />);
const Stats = shell(() => <Placeholder title="آمار" phase="فاز ۷" />);
const Earnings = shell(() => <Placeholder title="درآمد" phase="فاز ۹" />);
const Profile = shell(() => <Placeholder title="پروفایل" phase="فاز ۱۰" />);
const Settings = shell(() => <Placeholder title="تنظیمات" phase="فاز ۱۰" />);

/**
 * `/` serves the marketing page to a stranger and the dashboard to a signed-in
 * provider, so there is one canonical URL for the product rather than a
 * `/dashboard` split that anyone would have to remember.
 */
function RootRoute() {
  const { status } = useSession();
  if (status === 'restoring') return <RouteFallback />;
  if (status === 'anonymous') return <LandingPage />;
  return <Home />;
}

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
      <Route path="/" component={RootRoute} />
      <Route path="/login" component={LoginRoute} />
      {Gallery && <Route path="/dev/gallery" component={Gallery} />}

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
