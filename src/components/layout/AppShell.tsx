import { Suspense, lazy, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import {
  ACCOUNT_NAV,
  MOBILE_NAV,
  PRIMARY_NAV,
  SECONDARY_NAV,
  isActivePath,
  titleForPath,
  type NavItem,
} from '@/components/layout/nav';
import { useSession } from '@/auth/session';
import { useResource } from '@/application/resource';
import { getUnreadNotificationCount } from '@/api/providers';
import type { UnreadCountResponse } from '@/api/types';
import { toggleTheme, useTheme } from '@/lib/theme';
import { strings } from '@/lib/strings';
import { MenuIcon, MoonIcon, SunIcon } from '@/components/icons';
import { BrandMark } from '@/components/BrandMark';
import { SetupBanner } from '@/components/layout/SetupBanner';

// Offline bar + update/install prompts. Lazy because none of it renders on a
// first visit, and it must not sit in the entry chunk's critical path.
const PwaSurfaces = lazy(() => import('@/pwa/PwaSurfaces'));

/**
 * How many notifications this provider has not read.
 *
 * A separate, tiny endpoint rather than counting the unread rows of the list:
 * the badge is on every screen and the list is thirty rows deep, so counting
 * it here would fetch a page of notifications on every navigation to render
 * one number.
 *
 * Five-minute staleness. A notification is an SMS that already arrived on
 * their phone — this badge is a reminder to look at the record, not a live
 * alert, and polling it harder would spend a request per minute for a number
 * that changes a few times a day.
 */
function useUnreadCount(): number {
  const { data } = useResource<UnreadCountResponse>(
    'notifications:unread',
    () => getUnreadNotificationCount(),
    { staleMs: 5 * 60_000 },
  );
  return data?.unread ?? 0;
}

function NavLink({
  item,
  current,
  badge,
}: {
  item: NavItem;
  current: string;
  badge?: number;
}) {
  const active = isActivePath(item.href, current);
  const { Icon } = item;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={[
        'flex items-center gap-3 rounded-(--radius-md) px-3 py-2 text-sm font-bold',
        'transition-colors duration-(--duration-fast) ease-(--ease)',
        active
          ? 'bg-(--color-accent-wash) text-(--color-accent)'
          : 'text-(--color-text-soft) hover:bg-(--color-surface-hover) hover:text-(--color-text)',
      ].join(' ')}
    >
      <Icon />
      {item.label}
      {badge !== undefined && badge > 0 && (
        <span className="vg-tab__badge ms-auto">
          {/* The number, not a bare dot. "You have three things to look at"
              and "you have something" are different messages, and the dot
              only ever says the weaker one. */}
          {new Intl.NumberFormat('fa-IR').format(badge)}
          <span className="vg-visually-hidden">
            {' '}
            {strings.notifications.unread}
          </span>
        </span>
      )}
    </Link>
  );
}

function NavGroup({
  items,
  current,
  label,
  badges,
}: {
  items: NavItem[];
  current: string;
  label?: string;
  badges?: Record<string, number>;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      {label && <p className="vg-card__eyebrow mt-3 mb-1 px-3">{label}</p>}
      {items.map((item) => (
        <NavLink
          key={item.href}
          item={item}
          current={current}
          badge={badges?.[item.href]}
        />
      ))}
    </div>
  );
}

function ThemeToggle() {
  const { theme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'پوسته روشن' : 'پوسته تیره'}
      className="grid size-9 place-items-center rounded-(--radius-md) text-(--color-text-soft) transition-colors duration-(--duration-fast) hover:bg-(--color-surface-hover) hover:text-(--color-text)"
    >
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { provider } = useSession();
  const unread = useUnreadCount();

  return (
    // No background here on purpose: `body` already paints --color-bg, and an
    // opaque fill on this root would paint *over* any `fixed -z-10` layer —
    // negative-z descendants paint before in-flow block backgrounds. That is
    // what keeps AmbientBackdrop visible. See docs/roadmap.md §0.4.
    <div className="min-h-dvh">
      {/* Sidebar — glass, because it is chrome and there is exactly one of it. */}
      <aside className="vg-glass fixed inset-y-0 end-0 z-30 hidden w-64 flex-col overflow-y-auto rounded-none border-y-0 border-e-0 p-3 lg:flex">
        {/* The mark, not accent-coloured text. `.vg-brand` is generated from
            the same source as the landing site's lockup, so a provider who
            signed up from the marketing page meets the same identity here. */}
        <Link href="/" className="vg-brand px-3 py-3 text-lg">
          <BrandMark size={1.5} />
          {strings.brand.name}
          <span className="text-xs font-normal text-(--color-text-faint)">
            پنل
          </span>
        </Link>

        <nav className="flex flex-1 flex-col gap-1">
          <NavGroup items={PRIMARY_NAV} current={location} />
          <NavGroup items={SECONDARY_NAV} current={location} label="مدیریت" />
          <NavGroup
            items={ACCOUNT_NAV}
            current={location}
            label="حساب"
            badges={{ '/notifications': unread }}
          />
        </nav>

        {provider && (
          <div className="mt-3 flex items-center gap-2 border-t border-(--color-hair) px-3 pt-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-(--color-accent-wash) text-sm font-bold text-(--color-accent)">
              {(provider.displayName ?? '؟').slice(0, 1)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">
                {provider.displayName ?? 'بدون نام'}
              </span>
              <span className="block truncate text-xs text-(--color-text-soft)">
                @{provider.username}
              </span>
            </span>
            <ThemeToggle />
          </div>
        )}
      </aside>

      {/* Top bar — mobile and tablet only; the sidebar carries identity on desktop. */}
      <header className="vg-glass sticky top-0 z-20 flex items-center justify-between gap-2 rounded-none border-x-0 border-t-0 px-4 py-3 lg:hidden">
        <span className="flex min-w-0 items-center gap-2">
          <Link
            href="/"
            className="vg-brand text-base"
            aria-label={strings.brand.name}
          >
            <BrandMark size={1.35} />
          </Link>
          <span className="truncate text-sm text-(--color-text-soft)">
            {titleForPath(location)}
          </span>
        </span>
        <span className="flex items-center gap-1">
          <ThemeToggle />
          <Link
            href="/settings"
            aria-label={strings.nav.more}
            className="grid size-9 place-items-center rounded-(--radius-md) text-(--color-text-soft) transition-colors duration-(--duration-fast) hover:bg-(--color-surface-hover) hover:text-(--color-text)"
          >
            <MenuIcon />
          </Link>
        </span>
      </header>

      {/* pb-24 clears the bottom nav; lg:pe-64 clears the sidebar. */}
      <main className="mx-auto w-full max-w-6xl px-4 pt-4 pb-24 lg:pe-64 lg:pb-8">
        <Suspense fallback={null}>
          <PwaSurfaces profileComplete={provider?.profileComplete ?? false} />
        </Suspense>
        <SetupBanner />
        {children}
      </main>

      <nav
        aria-label={strings.nav.more}
        className="vg-glass fixed inset-x-0 bottom-0 z-30 flex justify-around rounded-none border-x-0 border-b-0 px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        {MOBILE_NAV.map((item) => {
          const active = isActivePath(item.href, location);
          const { Icon } = item;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={[
                'flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-(--radius-sm) px-1 py-1.5 text-[0.6875rem] font-bold',
                'transition-colors duration-(--duration-fast) ease-(--ease)',
                active ? 'text-(--color-accent)' : 'text-(--color-text-soft)',
              ].join(' ')}
            >
              <Icon />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
