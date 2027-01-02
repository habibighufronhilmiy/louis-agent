import { describe, expect, it } from 'vitest';
import { getBottomNavItems, getNavItems, isNavItemActive } from '@/components/nav-items';

describe('navigasi header dan bottom nav berdasarkan peran', () => {
  it('menampilkan "Saya" (/tasks/mine) pada bottom nav dan header untuk anggota', () => {
    const bottom = getBottomNavItems('member');
    expect(bottom).toHaveLength(5);
    expect(bottom.some((i) => i.href === '/tasks/mine' && i.label === 'Saya')).toBe(true);
    expect(bottom.some((i) => i.href === '/approvals')).toBe(false);

    const header = getNavItems('member');
    expect(header.some((i) => i.href === '/tasks/mine' && i.label === 'Saya')).toBe(true);
  });

  it('menampilkan "Setujui" (/approvals) pada bottom nav untuk PM dan tamu', () => {
    for (const role of ['pm', null, undefined] as const) {
      const bottom = getBottomNavItems(role);
      expect(bottom).toHaveLength(5);
      expect(bottom.some((i) => i.href === '/approvals' && i.label === 'Setujui')).toBe(true);
      expect(bottom.some((i) => i.href === '/tasks/mine')).toBe(false);
    }
  });

  it('tidak menyalakan /tasks saat berada di /tasks/mine', () => {
    expect(isNavItemActive('/tasks/mine', '/tasks/mine')).toBe(true);
    expect(isNavItemActive('/tasks/mine', '/tasks')).toBe(false);
    expect(isNavItemActive('/tasks', '/tasks')).toBe(true);
    expect(isNavItemActive('/tasks/t_01', '/tasks')).toBe(true);
    expect(isNavItemActive('/tasks/t_01', '/tasks/mine')).toBe(false);
    expect(isNavItemActive('/', '/')).toBe(true);
    expect(isNavItemActive('/tasks', '/')).toBe(false);
  });
});
