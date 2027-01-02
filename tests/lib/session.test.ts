import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSeed } from '@/lib/seed';
import type { Db } from '@/lib/types';

let authEnabled = false;
let authUser: { email?: string; user_metadata?: Record<string, unknown> } | null = null;
let memoryDb: Db;

vi.mock('@/lib/db', () => ({
  getDb: async () => memoryDb,
}));

vi.mock('@/lib/supabase/auth', () => ({
  isAuthEnabled: () => authEnabled,
  createServerAuthClient: async () => ({
    auth: {
      getUser: async () => ({
        data: { user: authUser },
        error: null,
      }),
    },
  }),
}));

const { getSession, requirePm, resolveSessionPerson } = await import('@/lib/session');
const { sanitizeNextPath } = await import('@/app/auth/callback/route');

describe('session and requirePm', () => {
  beforeEach(() => {
    memoryDb = structuredClone(defaultSeed());
    authEnabled = false;
    authUser = null;
  });

  it('resolves active PM, active member, inactive user, and unknown email', () => {
    expect(resolveSessionPerson('DINDA@studio.test', memoryDb.people)?.role).toBe('pm');
    expect(resolveSessionPerson('rani@studio.test', memoryDb.people)?.role).toBe('member');

    const rani = memoryDb.people.find((p) => p.id === 'p_rani')!;
    rani.active = false;
    expect(resolveSessionPerson('rani@studio.test', memoryDb.people)).toBeNull();

    expect(resolveSessionPerson('baru@luar.test', memoryDb.people, 'Tamu')).toEqual({
      id: null,
      name: 'Tamu',
      email: 'baru@luar.test',
      role: 'member',
      active: true,
      isDemo: false,
      workspaceId: null,
    });
    expect(resolveSessionPerson('', memoryDb.people)).toBeNull();
  });

  it('returns demo PM and allows requirePm when auth is not configured', async () => {
    authEnabled = false;
    const session = await getSession();
    expect(session?.isDemo).toBe(true);
    expect(session?.role).toBe('pm');
    await expect(requirePm()).resolves.toMatchObject({ role: 'pm', isDemo: true });
  });

  it('rejects unauthenticated, member, and inactive users when auth is enabled', async () => {
    authEnabled = true;

    authUser = null;
    await expect(getSession()).resolves.toBeNull();
    await expect(requirePm()).rejects.toThrow('Masuk sebagai PM');

    authUser = { email: 'rani@studio.test' };
    await expect(getSession()).resolves.toMatchObject({ role: 'member', isDemo: false });
    await expect(requirePm()).rejects.toThrow('Masuk sebagai PM');

    const dinda = memoryDb.people.find((p) => p.id === 'p_dinda')!;
    dinda.active = false;
    authUser = { email: 'dinda@studio.test' };
    await expect(getSession()).resolves.toBeNull();
    await expect(requirePm()).rejects.toThrow('Masuk sebagai PM');
  });

  it('allows active PM when auth is enabled', async () => {
    authEnabled = true;
    authUser = { email: 'dinda@studio.test' };
    await expect(requirePm()).resolves.toMatchObject({
      id: 'p_dinda',
      role: 'pm',
      active: true,
      isDemo: false,
    });
  });

  it('sanitizes next redirect path in auth callback', () => {
    expect(sanitizeNextPath('/tasks')).toBe('/tasks');
    expect(sanitizeNextPath('//evil.com')).toBe('/');
    expect(sanitizeNextPath('https://evil.com')).toBe('/');
    expect(sanitizeNextPath(null)).toBe('/');
  });
});

