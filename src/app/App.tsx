import { lazy, Suspense, type ComponentType } from 'react';
import { Redirect, Route, Switch } from 'wouter';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ToastProvider } from '@/components/Toast';
import { SessionProvider, useSession } from '@/auth/session';
import { RequireAuth } from '@/auth/RequireAuth';
import { AppShell } from '@/components/layout/AppShell';
import { BrandLoader } from '@/components/BrandLoader';
import { LoginPage } from '@/features/auth/LoginPage';
import { LandingPage } from '@/features/landing/LandingPage';
import { HomePage } from '@/features/home/HomePage';
import { hasSeenSetup } from '@/features/onboarding/setupState';

// Statically false in production, so Rollup drops the gallery chunk entirely.
const Gallery = import.meta.env.DEV
  ? lazy(() => import('@/dev/Gallery').then((m) => ({ default: m.Gallery })))
  : null;

// Purely decorative and behind all content, so deferring it is invisible — and
// it keeps the 16-glyph set off the critical path on every surface.
const AmbientBackdrop = lazy(() => import('@/components/AmbientBackdrop'));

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
const SettingsPage = lazy(() =>
  import('@/features/settings/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  })),
);
const SubscriptionPage = lazy(() =>
  import('@/features/subscription/SubscriptionPage').then((m) => ({
    default: m.SubscriptionPage,
  })),
);
const NotificationsPage = lazy(() =>
  import('@/features/notifications/NotificationsPage').then((m) => ({
    default: m.NotificationsPage,
  })),
);
const WalkInPage = lazy(() =>
  import('@/features/bookings/WalkInPage').then((m) => ({
    default: m.WalkInPage,
  })),
);
const BookingsPage = lazy(() =>
  import('@/features/bookings/BookingsPage').then((m) => ({
    default: m.BookingsPage,
  })),
);
const BookingDetailPage = lazy(() =>
  import('@/features/bookings/BookingDetailPage').then((m) => ({
    default: m.BookingDetailPage,
  })),
);
const EarningsPage = lazy(() =>
  import('@/features/earnings/EarningsPage').then((m) => ({
    default: m.EarningsPage,
  })),
);
const ClientsPage = lazy(() =>
  import('@/features/clients/ClientsPage').then((m) => ({
    default: m.ClientsPage,
  })),
);
const ProfilePage = lazy(() =>
  import('@/features/profile/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  })),
);
// Lazy like its siblings, and worth being lazy: the charts and the
// downsampler are dead weight on every route that is not /stats.
const StatsPage = lazy(() =>
  import('@/features/stats/StatsPage').then((m) => ({
    default: m.StatsPage,
  })),
);

/**
 * Shown while a route chunk downloads. The branded mark rather than a generic
 * ring: this is the same wait the first-load splash covers, and swapping one
 * loader for another between the two would read as two different products
 * handing off to each other.
 */
function RouteFallback() {
  return (
    <div className="grid min-h-[50dvh] place-items-center">
      <BrandLoader size={56} label="در حال بارگذاری…" />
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
const Settings = shell(SettingsPage);
const Subscription = shell(SubscriptionPage);
const Bookings = shell(BookingsPage);
const Notifications = shell(NotificationsPage);
const WalkIn = shell(WalkInPage);

const Clients = shell(ClientsPage);
const Stats = shell(StatsPage);
const Earnings = shell(EarningsPage);
const Profile = shell(ProfilePage);

/** Detail needs the route param, so it cannot use the plain `shell()` wrapper. */
function BookingDetail({ id }: { id: string }) {
  return (
    <RequireAuth>
      <AppShell>
        <Suspense fallback={<RouteFallback />}>
          <BookingDetailPage id={id} />
        </Suspense>
      </AppShell>
    </RequireAuth>
  );
}

/**
 * `/` serves the marketing page to a stranger and the dashboard to a signed-in
 * provider, so there is one canonical URL for the product rather than a
 * `/dashboard` split that anyone would have to remember.
 */
function RootRoute() {
  const { status, provider } = useSession();
  if (status === 'restoring') return <RouteFallback />;
  if (status === 'anonymous') return <LandingPage />;

  // First-run only. Keyed off `hasSeenSetup` rather than `profileComplete`
  // alone — the latter made onboarding inescapable, because every route
  // redirected back to a wizard that had no way out. Once the provider has
  // been offered setup, an incomplete profile is a banner, not a redirect.
  if (provider && !provider.profileComplete && !hasSeenSetup()) {
    return <Redirect to="/onboarding" replace />;
  }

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
      {/* BEFORE `/bookings/:id`. `Switch` is first-match-wins, so declaring
          this after the parameterised route would resolve `walk-in` as a
          reservation id and render a detail page for a booking that does not
          exist — a 404 for a route that is right there. */}
      <Route path="/bookings/walk-in" component={WalkIn} />
      <Route path="/notifications" component={Notifications} />
      <Route path="/bookings/:id">
        {(params) => <BookingDetail id={params.id} />}
      </Route>
      <Route path="/clients" component={Clients} />
      <Route path="/clients/:id" component={Clients} />
      <Route path="/services" component={Services} />
      <Route path="/schedule" component={Schedule} />
      <Route path="/stats" component={Stats} />
      <Route path="/earnings" component={Earnings} />
      <Route path="/profile" component={Profile} />
      <Route path="/subscription" component={Subscription} />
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
          {/* Mounted here rather than inside AppShell, and unkeyed, because
              `shell()` gives every route its own AppShell identity — <Switch>
              would unmount and remount it on each navigation, wiping and
              refilling the whole glyph field on every tap. Outside the Switch
              it renders once and drifts uninterrupted across route changes. */}
          <Suspense fallback={null}>
            <AmbientBackdrop />
          </Suspense>

          <Suspense fallback={<RouteFallback />}>
            <Routes />
          </Suspense>
        </ToastProvider>
      </SessionProvider>
    </ErrorBoundary>
  );
}
