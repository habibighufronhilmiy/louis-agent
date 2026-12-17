'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@/components/ui';

const ITEMS = [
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

const MINE_ITEM = {
  href: '/tasks/mine',
  label: 'Saya',
  icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-3.5 3.2-6 8-6s8 2.5 8 6',
};

export function BottomNav({ showMine = false }: { showMine?: boolean }) {
  const pathname = usePathname();
  if (pathname.startsWith('/t/')) return null;

  const items = showMine
    ? ITEMS.map((item) => (item.href === '/approvals' ? MINE_ITEM : item))
    : ITEMS;

  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'flex min-h-12 flex-col items-center justify-center gap-1 py-2 text-[10px] leading-none transition-colors',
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
