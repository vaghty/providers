import type { ComponentType, SVGProps } from 'react';
import {
  BellIcon,
  CalendarIcon,
  ChartIcon,
  ClockIcon,
  HomeIcon,
  ListIcon,
  ScissorsIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
} from '@/components/icons';
import { strings } from '@/lib/strings';

export interface NavItem {
  href: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}

export const PRIMARY_NAV: NavItem[] = [
  { href: '/', label: strings.nav.home, Icon: HomeIcon },
  { href: '/calendar', label: strings.nav.calendar, Icon: CalendarIcon },
  { href: '/bookings', label: strings.nav.bookings, Icon: ListIcon },
  { href: '/clients', label: strings.nav.clients, Icon: UsersIcon },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: '/services', label: strings.nav.services, Icon: ScissorsIcon },
  { href: '/schedule', label: strings.nav.schedule, Icon: ClockIcon },
  { href: '/stats', label: strings.nav.stats, Icon: ChartIcon },
  { href: '/earnings', label: strings.nav.earnings, Icon: WalletIcon },
];

export const ACCOUNT_NAV: NavItem[] = [
  { href: '/notifications', label: strings.nav.notifications, Icon: BellIcon },
  { href: '/profile', label: strings.nav.profile, Icon: UserIcon },
  {
    href: '/subscription',
    label: strings.nav.subscription,
    Icon: WalletIcon,
  },
  { href: '/settings', label: strings.nav.settings, Icon: SettingsIcon },
];

export const ALL_NAV = [...PRIMARY_NAV, ...SECONDARY_NAV, ...ACCOUNT_NAV];

/**
 * What the mobile bottom bar shows: the four primary destinations plus
 * settings.
 *
 * Named by HREF, not by `ACCOUNT_NAV[1]`, which is what it was. That index
 * silently became «پروفایل» the moment notifications were inserted at the
 * top of the account group — a fifth tab quietly changing what it does,
 * with nothing failing and no test noticing. A lookup by href either finds
 * the route or the `find` returns undefined and the bar renders four items;
 * neither outcome is a different destination behind the same icon.
 */
export const MOBILE_NAV: NavItem[] = [
  ...PRIMARY_NAV,
  ...ACCOUNT_NAV.filter((item) => item.href === '/settings'),
];

/**
 * Pure so it can be unit-tested without rendering a router.
 * `/` matches only itself — every other item matches its own subtree, so
 * `/bookings/abc` still highlights «نوبت‌ها».
 */
export function isActivePath(href: string, current: string): boolean {
  if (href === '/') return current === '/';
  return current === href || current.startsWith(`${href}/`);
}

/** Title shown in the mobile top bar for the current route. */
export function titleForPath(current: string): string {
  const match = ALL_NAV.find((item) => isActivePath(item.href, current));
  return match?.label ?? strings.brand.panel;
}
