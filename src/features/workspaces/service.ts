import { getDb, mutate } from '@/lib/db';
import { newId, nowIso } from '@/lib/ids';
import { DEFAULT_WORKSPACE_ID, DEFAULT_WORKSPACE_NAME, workspaceIdOf } from '@/lib/tenancy';
import type { Person, Workspace } from '@/lib/types';

export type CreateWorkspaceResult =
  | { ok: true; workspaceId: string; personId: string }
  | { ok: false; error: string };

/**
 * Self-serve: pengguna yang sudah login (dan belum terdaftar di tim mana pun)
 * membuat workspace sendiri dan otomatis menjadi PM di workspace itu.
 */
export async function createWorkspaceForEmail(input: {
  email: string;
  name: string;
  workspaceName: string;
}): Promise<CreateWorkspaceResult> {
  const email = input.email.trim().toLowerCase().slice(0, 120);
  const name = input.name.trim().slice(0, 80);
  const workspaceName = input.workspaceName.trim().slice(0, 80);

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { ok: false, error: 'Email tidak valid' };
  }
  if (name.length < 2) return { ok: false, error: 'Nama minimal 2 karakter' };
  if (workspaceName.length < 2) {
    return { ok: false, error: 'Nama tim/workspace minimal 2 karakter' };
  }

  return mutate((db) => {
    const existing = db.people.find((p) => p.email.trim().toLowerCase() === email);
    if (existing) {
      return {
        ok: false as const,
        error: 'Email ini sudah terdaftar di sebuah workspace. Minta PM mengundang atau masuk ke workspace tersebut.',
      };
    }

    const workspaces: Workspace[] = db.workspaces ?? [
      { id: DEFAULT_WORKSPACE_ID, name: DEFAULT_WORKSPACE_NAME, createdAt: nowIso() },
    ];
    const workspace: Workspace = { id: newId('w'), name: workspaceName, createdAt: nowIso() };
    const person: Person = {
      id: newId('p'),
      name,
      email,
      managerId: null,
      role: 'pm',
      active: true,
      workspaceId: workspace.id,
    };
    db.workspaces = [...workspaces, workspace];
    db.people.push(person);
    return { ok: true as const, workspaceId: workspace.id, personId: person.id };
  });
}

export async function listWorkspaceNames(): Promise<Workspace[]> {
  const db = await getDb();
  return db.workspaces ?? [];
}

export async function renameWorkspace(
  workspaceId: string,
  rawName: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const name = rawName.trim().slice(0, 80);
  if (name.length < 2) return { ok: false, error: 'Nama workspace minimal 2 karakter' };
  return mutate((db) => {
    const workspace = (db.workspaces ?? []).find((w) => w.id === workspaceId);
    if (!workspace) return { ok: false as const, error: 'Workspace tidak ditemukan' };
    workspace.name = name;
    return { ok: true as const };
  });
}

export async function deleteWorkspace(
  workspaceId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (workspaceId === DEFAULT_WORKSPACE_ID) {
    return { ok: false, error: 'Workspace demo tidak bisa dihapus' };
  }
  return mutate((db) => {
    if (!(db.workspaces ?? []).some((w) => w.id === workspaceId)) {
      return { ok: false as const, error: 'Workspace tidak ditemukan' };
    }
    const taskIds = new Set(
      db.tasks.filter((t) => workspaceIdOf(t) === workspaceId).map((t) => t.id)
    );
    db.workspaces = (db.workspaces ?? []).filter((w) => w.id !== workspaceId);
    db.people = db.people.filter((p) => workspaceIdOf(p) !== workspaceId);
    db.meetings = db.meetings.filter((m) => workspaceIdOf(m) !== workspaceId);
    db.tasks = db.tasks.filter((t) => workspaceIdOf(t) !== workspaceId);
    db.events = db.events.filter((e) => !taskIds.has(e.taskId));
    db.approvals = db.approvals.filter((a) => !taskIds.has(a.taskId));
    return { ok: true as const };
  });
}
