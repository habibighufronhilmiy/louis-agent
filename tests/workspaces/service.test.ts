import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSeed } from '@/lib/seed';
import type { Db } from '@/lib/types';

let memoryDb: Db;

vi.mock('@/lib/db', () => ({
  getDb: async (): Promise<Db> => memoryDb,
  mutate: async <T,>(fn: (db: Db) => T | Promise<T>): Promise<T> => fn(memoryDb),
}));

const { createWorkspaceForEmail, deleteWorkspace, renameWorkspace } =
  await import('@/features/workspaces/service');

beforeEach(() => {
  memoryDb = structuredClone(defaultSeed());
});

describe('createWorkspaceForEmail', () => {
  it('creates a new workspace and makes the signer-up an active PM', async () => {
    const result = await createWorkspaceForEmail({
      email: 'owner@agensi.id',
      name: 'Owner Agensi',
      workspaceName: 'Agensi Baru',
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const workspace = memoryDb.workspaces?.find((w) => w.id === result.workspaceId);
    expect(workspace?.name).toBe('Agensi Baru');
    const person = memoryDb.people.find((p) => p.id === result.personId);
    expect(person).toMatchObject({
      email: 'owner@agensi.id',
      role: 'pm',
      active: true,
      workspaceId: result.workspaceId,
    });
    expect(result.workspaceId).not.toBe('w_demo');
  });

  it('rejects an email already registered in any workspace', async () => {
    const result = await createWorkspaceForEmail({
      email: 'dinda@studio.test',
      name: 'Dinda Lain',
      workspaceName: 'Agensi Lain',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('sudah terdaftar');
  });

  it('renames and deletes a workspace without touching another one', async () => {
    const created = await createWorkspaceForEmail({
      email: 'owner@agensi.id',
      name: 'Owner Agensi',
      workspaceName: 'Agensi Baru',
    });
    if (!created.ok) throw new Error('gagal membuat');
    const wsId = created.workspaceId;

    expect(await renameWorkspace(wsId, 'Agensi Ganti Nama')).toEqual({ ok: true });
    expect(memoryDb.workspaces?.find((w) => w.id === wsId)?.name).toBe('Agensi Ganti Nama');
    expect((await renameWorkspace(wsId, 'x')).ok).toBe(false);

    const beforePeople = memoryDb.people.length;
    expect(await deleteWorkspace(wsId)).toEqual({ ok: true });
    expect(memoryDb.workspaces?.some((w) => w.id === wsId)).toBe(false);
    expect(memoryDb.people.length).toBe(beforePeople - 1);
    expect(memoryDb.people.some((p) => p.id === 'p_dinda')).toBe(true);
    expect((await deleteWorkspace('w_demo')).ok).toBe(false);
  });

  it('validates inputs', async () => {
    expect(
      (
        await createWorkspaceForEmail({
          email: 'bukan-email',
          name: 'Budi',
          workspaceName: 'Tim',
        })
      ).ok
    ).toBe(false);
    expect(
      (
        await createWorkspaceForEmail({
          email: 'budi@agensi.id',
          name: 'B',
          workspaceName: 'Tim',
        })
      ).ok
    ).toBe(false);
    expect(
      (
        await createWorkspaceForEmail({
          email: 'budi@agensi.id',
          name: 'Budi',
          workspaceName: 'T',
        })
      ).ok
    ).toBe(false);
  });
});
