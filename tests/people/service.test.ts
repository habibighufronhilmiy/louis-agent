import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSeed } from '@/lib/seed';
import type { Db } from '@/lib/types';

let memoryDb: Db;

vi.mock('@/lib/db', () => ({
  mutate: async <T,>(fn: (db: Db) => T | Promise<T>): Promise<T> => fn(memoryDb),
}));

const { activePeople, createPerson, setPersonActive, updatePerson } = await import(
  '@/features/people/service'
);

describe('people service (B4)', () => {
  beforeEach(() => {
    memoryDb = structuredClone(defaultSeed());
  });

  it('filters active people', () => {
    memoryDb.people[1].active = false;
    const active = activePeople(memoryDb.people);
    expect(active.some((p) => p.id === memoryDb.people[1].id)).toBe(false);
    expect(active).toHaveLength(memoryDb.people.length - 1);
  });

  it('creates a person with explicit role or defaults to member', async () => {
    const pm = await createPerson({
      name: 'Nadia Putri',
      email: 'Nadia@studio.test',
      managerId: '',
      role: 'pm',
    });
    expect(pm.ok).toBe(true);
    if (pm.ok) {
      const created = memoryDb.people.find((p) => p.id === pm.id)!;
      expect(created.email).toBe('nadia@studio.test');
      expect(created.role).toBe('pm');
      expect(created.active).toBe(true);
    }

    const member = await createPerson({
      name: 'Tono Wijaya',
      email: 'tono@studio.test',
      managerId: 'p_dinda',
    });
    expect(member.ok).toBe(true);
    if (member.ok) {
      expect(memoryDb.people.find((p) => p.id === member.id)?.role).toBe('member');
    }
  });

  it('rejects manager cycles (self, 2-node, and 3-node)', async () => {
    const selfRes = await updatePerson('p_rani', {
      name: 'Rani Kusuma',
      email: 'rani@studio.test',
      managerId: 'p_rani',
      role: 'member',
    });
    expect(selfRes).toEqual({ ok: false, error: 'Penunjukan atasan ini membentuk lingkaran' });

    // p_dinda -> null, p_rani -> p_dinda; make p_bagas -> p_rani, then p_dinda -> p_bagas (cycle!)
    await updatePerson('p_bagas', {
      name: 'Bagas Nugroho',
      email: 'bagas@studio.test',
      managerId: 'p_rani',
      role: 'member',
    });

    const cycleRes = await updatePerson('p_dinda', {
      name: 'Dinda Pratiwi',
      email: 'dinda@studio.test',
      managerId: 'p_bagas',
      role: 'pm',
    });
    expect(cycleRes).toEqual({ ok: false, error: 'Penunjukan atasan ini membentuk lingkaran' });
  });

  it('prevents demoting or deactivating the last active PM', async () => {
    const demoteLast = await updatePerson('p_dinda', {
      name: 'Dinda Pratiwi',
      email: 'dinda@studio.test',
      managerId: '',
      role: 'member',
    });
    expect(demoteLast).toEqual({ ok: false, error: 'Minimal harus ada satu PM aktif' });

    const deactivateLast = await setPersonActive('p_dinda', false);
    expect(deactivateLast).toEqual({ ok: false, error: 'Tidak bisa menonaktifkan PM aktif terakhir' });

    // Promote Rani to PM, then Dinda can be demoted or deactivated
    await updatePerson('p_rani', {
      name: 'Rani Kusuma',
      email: 'rani@studio.test',
      managerId: '',
      role: 'pm',
    });

    const demoteNow = await updatePerson('p_dinda', {
      name: 'Dinda Pratiwi',
      email: 'dinda@studio.test',
      managerId: 'p_rani',
      role: 'member',
    });
    expect(demoteNow.ok).toBe(true);

    const deactivateRani = await setPersonActive('p_rani', false);
    expect(deactivateRani).toEqual({ ok: false, error: 'Tidak bisa menonaktifkan PM aktif terakhir' });
  });

  it('toggles member active status cleanly', async () => {
    const off = await setPersonActive('p_bagas', false);
    expect(off.ok).toBe(true);
    expect(memoryDb.people.find((p) => p.id === 'p_bagas')?.active).toBe(false);

    const on = await setPersonActive('p_bagas', true);
    expect(on.ok).toBe(true);
    expect(memoryDb.people.find((p) => p.id === 'p_bagas')?.active).toBe(true);
  });
});

