'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getBottomNavItems, isNavItemActive } from '@/components/nav-items';
import { cx } from '@/components/ui';
import type { PersonRole } from '@/lib/types';

export function BottomNav({ role }: { role?: PersonRole | null }) {
  const pathname = usePathname();
  if (
    !role ||
    pathname.startsWith('/t/') ||
    pathname.startsWith('/invite/') ||
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/onboarding' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password'
  ) {
    return null;
  }

  const items = getBottomNavItems(role);

  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] sm:hidden"
    >
      <ul className={items.length === 1 ? 'grid grid-cols-1' : 'grid grid-cols-5'}>
        {items.map((item) => {
          const active = isNavItemActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'flex min-h-12 flex-col items-center justify-center gap-1 py-2 text-[11px] leading-none transition-colors',
                  active ? 'text-brand' : 'text-muted'
                )}
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={active ? 2 : 1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-5"
                >
                  <path d={item.icon} />
                </svg>
                <span className={active ? 'font-semibold' : ''}>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
