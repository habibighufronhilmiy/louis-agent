import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSeed } from '@/lib/seed';
import type { Db } from '@/lib/types';

let authEnabled = true;
let getUserResult: { data: { user: { email?: string; user_metadata?: Record<string, unknown> } | null }; error: Error | null } = {
  data: { user: null },
  error: null,
};
let memoryDb: Db;

vi.mock('@/lib/db', () => ({
  getDb: async () => memoryDb,
}));

vi.mock('@/lib/supabase/auth', () => ({
  isAuthEnabled: () => authEnabled,
  createServerAuthClient: async () => ({
    auth: {
      getUser: async () => getUserResult,
    },
  }),
}));

const { currentUser, getSession, requirePm, resolveSessionPerson } = await import('@/lib/session');

describe('session role resolution edge cases (F2)', () => {
  beforeEach(() => {
    memoryDb = structuredClone(defaultSeed());
    authEnabled = true;
    getUserResult = { data: { user: null }, error: null };
  });

  it('handles padded/mixed-case emails and derives name from local-part when unknown user has no full_name', () => {
    expect(resolveSessionPerson('  RANI@STUDIO.TEST  ', memoryDb.people)).toMatchObject({
      id: 'p_rani',
      name: 'Rani Kusuma',
      role: 'member',
      active: true,
      isDemo: false,
    });

    expect(resolveSessionPerson('  Sari.W@Agency.ID ', memoryDb.people)).toEqual({
      id: null,
      name: 'sari.w',
      email: 'sari.w@agency.id',
      role: 'member',
      active: true,
      isDemo: false,
      workspaceId: null,
    });
  });

  it('fails closed when Supabase getUser returns an auth error', async () => {
    getUserResult = {
      data: { user: { email: 'dinda@studio.test' } },
      error: new Error('JWT expired'),
    };

    await expect(getSession()).resolves.toBeNull();
    await expect(requirePm()).rejects.toThrow('Masuk sebagai PM');
  });

  it('uses full_name metadata for authenticated external member and demo PM when auth is disabled', async () => {
    getUserResult = {
      data: { user: { email: 'juri@techleague.id', user_metadata: { full_name: 'Juri Lomba' } } },
      error: null,
    };
    await expect(getSession()).resolves.toEqual({
      id: null,
      name: 'Juri Lomba',
      email: 'juri@techleague.id',
      role: 'member',
      active: true,
      isDemo: false,
      workspaceId: null,
    });
    await expect(requirePm()).rejects.toThrow('Masuk sebagai PM');

    authEnabled = false;
    await expect(getSession()).resolves.toEqual({
      id: 'p_dinda',
      name: currentUser.name,
      email: currentUser.email,
      role: 'pm',
      active: true,
      isDemo: true,
      workspaceId: 'w_demo',
    });
  });
});
