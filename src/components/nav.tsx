'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@/components/ui';

const NAV = [
  { href: '/', label: 'Dasbor' },
  { href: '/tasks', label: 'Tugas' },
  { href: '/approvals', label: 'Persetujuan' },
  { href: '/people', label: 'Tim' },
  { href: '/audit', label: 'Audit' },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigasi utama" className="flex items-center gap-4 sm:gap-6">
      {NAV.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cx(
              'relative py-1 text-sm transition-colors',
              active ? 'text-white' : 'text-brandink/70 hover:text-white'
            )}
          >
            {item.label}
            <span
              aria-hidden
              className={cx(
                'absolute -bottom-1 left-0 h-0.5 w-full rounded-full',
                active ? 'bg-lime' : 'bg-transparent'
              )}
            />
          </Link>
        );
      })}
    </nav>
  );
}
