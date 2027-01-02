import type { Db, Workspace } from './types';

export const DEFAULT_WORKSPACE_ID = 'w_demo';
export const DEFAULT_WORKSPACE_NAME = 'Studio Demo';

export function defaultWorkspace(createdAt = new Date().toISOString()): Workspace {
  return { id: DEFAULT_WORKSPACE_ID, name: DEFAULT_WORKSPACE_NAME, createdAt };
}

/** Data lama (tanpa workspaceId) tetap terbaca di workspace demo. */
export function workspaceIdOf(record: { workspaceId?: string }): string {
  return record.workspaceId || DEFAULT_WORKSPACE_ID;
}

/** Tampilan Db yang hanya berisi satu workspace; events/approvals ikut task-nya. */
export function scopeDb(raw: Db, workspaceId: string): Db {
  const people = raw.people.filter((p) => workspaceIdOf(p) === workspaceId);
  const meetings = raw.meetings.filter((m) => workspaceIdOf(m) === workspaceId);
  const tasks = raw.tasks.filter((t) => workspaceIdOf(t) === workspaceId);
  const taskIds = new Set(tasks.map((t) => t.id));
  const workspaces = raw.workspaces ?? [defaultWorkspace()];
  return {
    workspaces: workspaces.filter((w) => w.id === workspaceId),
    people,
    meetings,
    tasks,
    events: raw.events.filter((e) => taskIds.has(e.taskId)),
    approvals: raw.approvals.filter((a) => taskIds.has(a.taskId)),
  };
}

/** Menulis kembali hasil perubahan satu workspace ke snapshot penuh tanpa menyentuh workspace lain. */
export function mergeScoped(raw: Db, scoped: Db, workspaceId: string): void {
  const priorTaskIds = new Set(
    raw.tasks.filter((t) => workspaceIdOf(t) === workspaceId).map((t) => t.id)
  );
  const workspaces = raw.workspaces ?? [defaultWorkspace()];
  const scopedWorkspaces = scoped.workspaces ?? [];
  raw.workspaces = [
    ...workspaces.filter((w) => w.id !== workspaceId),
    ...scopedWorkspaces.filter((w) => w.id === workspaceId),
  ];
  if (scopedWorkspaces.length === 0 && !raw.workspaces.some((w) => w.id === workspaceId)) {
    raw.workspaces.push(defaultWorkspace());
  }
  raw.people = [
    ...raw.people.filter((p) => workspaceIdOf(p) !== workspaceId),
    ...scoped.people,
  ];
  raw.meetings = [
    ...raw.meetings.filter((m) => workspaceIdOf(m) !== workspaceId),
    ...scoped.meetings,
  ];
  raw.tasks = [
    ...raw.tasks.filter((t) => workspaceIdOf(t) !== workspaceId),
    ...scoped.tasks,
  ];
  const allTaskIds = new Set([...priorTaskIds, ...scoped.tasks.map((t) => t.id)]);
  raw.events = [
    ...raw.events.filter((e) => !allTaskIds.has(e.taskId)),
    ...scoped.events,
  ];
  raw.approvals = [
    ...raw.approvals.filter((a) => !allTaskIds.has(a.taskId)),
    ...scoped.approvals,
  ];
}

export function workspaceIdsIn(db: Db): string[] {
  const ids = new Set<string>();
  for (const workspace of db.workspaces ?? []) ids.add(workspace.id);
  for (const record of [...db.people, ...db.meetings, ...db.tasks]) {
    ids.add(workspaceIdOf(record));
  }
  if (ids.size === 0) ids.add(DEFAULT_WORKSPACE_ID);
  return [...ids];
}
