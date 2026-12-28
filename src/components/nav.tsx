'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getNavItems, isNavItemActive } from '@/components/nav-items';
import { cx } from '@/components/ui';
import type { PersonRole } from '@/lib/types';

export function Nav({ role }: { role?: PersonRole | null }) {
  const pathname = usePathname();
  const items = getNavItems(role);

  return (
    <nav aria-label="Navigasi utama" className="flex items-center gap-4 sm:gap-6">
      {items.map((item) => {
        const active = isNavItemActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cx(
              'relative py-1 text-sm transition-colors focus-visible:outline-lime',
              active ? 'text-white' : 'text-brandink/80 hover:text-white'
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
