import type { PersonRole } from '@/lib/types';

export type NavItem = {
  href: string;
  label: string;
};

export type BottomNavItem = NavItem & {
  icon: string;
};

const PM_NAV: NavItem[] = [
  { href: '/', label: 'Dasbor' },
  { href: '/tasks', label: 'Tugas' },
  { href: '/approvals', label: 'Persetujuan' },
  { href: '/people', label: 'Tim' },
  { href: '/audit', label: 'Audit' },
];

const MEMBER_NAV: NavItem[] = [
  { href: '/', label: 'Dasbor' },
  { href: '/tasks/mine', label: 'Saya' },
  { href: '/tasks', label: 'Tugas' },
  { href: '/people', label: 'Tim' },
  { href: '/audit', label: 'Audit' },
];

const PM_BOTTOM_NAV: BottomNavItem[] = [
  { href: '/', label: 'Dasbor', icon: 'M4 10.5 12 4l8 6.5V20H4z' },
  { href: '/tasks', label: 'Tugas', icon: 'M5 7h14M5 12h14M5 17h9' },
  { href: '/approvals', label: 'Setujui', icon: 'M5 12.5 9 17l10-10' },
  {
    href: '/people',
    label: 'Tim',
    icon: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3 2.7-5 6-5s6 2 6 5M17 11a2.5 2.5 0 1 0 0-5M17.5 15c2 .6 3.5 2.3 3.5 5',
  },
  { href: '/audit', label: 'Audit', icon: 'M12 7v5l3 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z' },
];

const MEMBER_BOTTOM_NAV: BottomNavItem[] = [
  { href: '/', label: 'Dasbor', icon: 'M4 10.5 12 4l8 6.5V20H4z' },
  {
    href: '/tasks/mine',
    label: 'Saya',
    icon: 'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c0-3.2 3.1-5.5 7-5.5s7 2.3 7 5.5',
  },
  { href: '/tasks', label: 'Tugas', icon: 'M5 7h14M5 12h14M5 17h9' },
  {
    href: '/people',
    label: 'Tim',
    icon: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3 2.7-5 6-5s6 2 6 5M17 11a2.5 2.5 0 1 0 0-5M17.5 15c2 .6 3.5 2.3 3.5 5',
  },
  { href: '/audit', label: 'Audit', icon: 'M12 7v5l3 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z' },
];

export function getNavItems(role?: PersonRole | null): NavItem[] {
  return role === 'member' ? MEMBER_NAV : PM_NAV;
}

export function getBottomNavItems(role?: PersonRole | null): BottomNavItem[] {
  return role === 'member' ? MEMBER_BOTTOM_NAV : PM_BOTTOM_NAV;
}

export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  if (href === '/tasks/mine') {
    return pathname === '/tasks/mine' || pathname.startsWith('/tasks/mine/');
  }
  if (href === '/tasks') {
    return pathname === '/tasks' || (pathname.startsWith('/tasks/') && !pathname.startsWith('/tasks/mine'));
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
