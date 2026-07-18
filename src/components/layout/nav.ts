import type { ComponentType, SVGProps } from 'react';
import {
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
  { href: '/profile', label: strings.nav.profile, Icon: UserIcon },
  { href: '/settings', label: strings.nav.settings, Icon: SettingsIcon },
];

export const ALL_NAV = [...PRIMARY_NAV, ...SECONDARY_NAV, ...ACCOUNT_NAV];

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
