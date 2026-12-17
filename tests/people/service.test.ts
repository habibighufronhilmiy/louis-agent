import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Db } from '@/lib/types';

let memoryDb: Db;

vi.mock('@/lib/db', () => ({
  mutate: async <T,>(fn: (db: Db) => T | Promise<T>): Promise<T> => fn(memoryDb),
}));

const { createPerson, setPersonActive, updatePerson } = await import(
  '@/features/people/service'
);

function seed(): Db {
  return {
    people: [
      { id: 'p_pm', name: 'Dinda', email: 'dinda@studio.test', managerId: null, role: 'pm', active: true },
      { id: 'p_a', name: 'Rani', email: 'rani@studio.test', managerId: 'p_pm', role: 'member', active: true },
      { id: 'p_b', name: 'Bagas', email: 'bagas@studio.test', managerId: 'p_a', role: 'member', active: true },
    ],
    meetings: [],
    tasks: [],
    events: [],
    approvals: [],
  };
}

describe('people service', () => {
  beforeEach(() => {
    memoryDb = seed();
  });

  it('creates a person with explicit role and active flag', async () => {
    const result = await createPerson({
      name: 'Sinta',
      email: 'SINTA@studio.test',
      managerId: 'p_pm',
      role: 'pm',
    });
    expect(result.ok).toBe(true);
    const created = memoryDb.people.find((p) => p.email === 'sinta@studio.test');
    expect(created?.role).toBe('pm');
    expect(created?.active).toBe(true);
  });

  it('rejects duplicate emails', async () => {
    const result = await createPerson({
      name: 'Rani Lain',
      email: 'rani@studio.test',
      managerId: '',
    });
    expect(result).toEqual({ ok: false, error: 'Email ini sudah terdaftar' });
  });

  it('updates name, email, and manager, but rejects cycles', async () => {
    const ok = await updatePerson('p_pm', {
      name: 'Dinda P',
      email: 'dinda@studio.test',
      managerId: '',
      role: 'pm',
    });
    expect(ok.ok).toBe(true);

    const cycle = await updatePerson('p_a', {
      name: 'Rani',
      email: 'rani@studio.test',
      managerId: 'p_b',
      role: 'member',
    });
    expect(cycle).toEqual({ ok: false, error: 'Atasan membentuk lingkaran' });
  });

  it('keeps at least one active PM', async () => {
    const demote = await updatePerson('p_pm', {
      name: 'Dinda',
      email: 'dinda@studio.test',
      managerId: '',
      role: 'member',
    });
    expect(demote).toEqual({ ok: false, error: 'Minimal harus ada satu PM aktif' });

    const off = await setPersonActive('p_pm', false);
    expect(off).toEqual({ ok: false, error: 'Minimal harus ada satu PM aktif' });
  });

  it('deactivates and reactivates a member', async () => {
    expect(await setPersonActive('p_a', false)).toEqual({ ok: true });
    expect(memoryDb.people.find((p) => p.id === 'p_a')?.active).toBe(false);
    expect(await setPersonActive('p_a', true)).toEqual({ ok: true });
    expect(memoryDb.people.find((p) => p.id === 'p_a')?.active).toBe(true);
  });
});
