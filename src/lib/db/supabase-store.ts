import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { defaultSeed } from '../seed';
import { defaultWorkspace, workspaceIdOf } from '../tenancy';
import type {
  Approval,
  Db,
  Meeting,
  Person,
  Task,
  TaskEvent,
  TraceStep,
  Workspace,
} from '../types';
import type { Store } from './types';

type Row = Record<string, unknown>;

const TABLES = ['workspaces', 'people', 'meetings', 'tasks', 'events', 'approvals'] as const;
type Table = (typeof TABLES)[number];
type StoreError = Error & { code?: string; table?: Table };

function workspaceToRow(w: Workspace): Row {
  return { id: w.id, name: w.name, created_at: w.createdAt };
}

function workspaceFromRow(r: Row): Workspace {
  return { id: String(r.id), name: String(r.name), createdAt: String(r.created_at) };
}

function personToRow(p: Person): Row {
  return {
    id: p.id,
    name: p.name,
    email: p.email,
    manager_id: p.managerId,
    role: p.role,
    active: p.active,
    workspace_id: workspaceIdOf(p),
    invite_status: p.inviteStatus ?? 'none',
    invited_at: p.invitedAt ?? null,
  };
}

function personFromRow(r: Row): Person {
  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    managerId: (r.manager_id as string | null) ?? null,
    role: r.role === 'pm' ? 'pm' : 'member',
    active: r.active === undefined ? true : Boolean(r.active),
    workspaceId: typeof r.workspace_id === 'string' ? r.workspace_id : 'w_demo',
    inviteStatus:
      r.invite_status === 'sent' ||
      r.invite_status === 'failed' ||
      r.invite_status === 'skipped'
        ? r.invite_status
        : 'none',
    invitedAt: (r.invited_at as string | null) ?? null,
  };
}

function meetingToRow(m: Meeting): Row {
  return {
    id: m.id,
    title: m.title,
    meeting_date: m.date,
    transcript: m.transcript,
    summary: m.summary ?? null,
    status: m.status,
    trace: m.trace,
    created_at: m.createdAt,
    start_time: m.startTime ?? null,
    duration_minutes: m.durationMinutes ?? null,
    meeting_url: m.meetingUrl ?? null,
    attendee_ids: m.attendeeIds ?? [],
    workspace_id: workspaceIdOf(m),
  };
}

function meetingFromRow(r: Row): Meeting {
  return {
    id: String(r.id),
    title: String(r.title),
    date: String(r.meeting_date),
    transcript: String(r.transcript),
    summary: (r.summary as string | null) ?? null,
    status: r.status as Meeting['status'],
    trace: (r.trace as TraceStep[]) ?? [],
    createdAt: String(r.created_at),
    startTime: (r.start_time as string | null) ?? null,
    durationMinutes:
      r.duration_minutes === null || r.duration_minutes === undefined
        ? null
        : Number(r.duration_minutes),
    meetingUrl: (r.meeting_url as string | null) ?? null,
    attendeeIds: Array.isArray(r.attendee_ids) ? r.attendee_ids.map(String) : [],
    workspaceId: typeof r.workspace_id === 'string' ? r.workspace_id : 'w_demo',
  };
}

function taskToRow(t: Task): Row {
  return {
    id: t.id,
    meeting_id: t.meetingId,
    title: t.title,
    owner_id: t.ownerId,
    owner_name: t.ownerName,
    due_date: t.dueDate,
    priority: t.priority,
    quote: t.quote,
    confidence: t.confidence,
    status: t.status,
    recurring: t.recurring,
    evidence: t.evidence,
    reminder_count: t.reminderCount,
    last_nudge_at: t.lastNudgeAt,
    escalated_at: t.escalatedAt,
    created_at: t.createdAt,
    updated_at: t.updatedAt,
    workspace_id: workspaceIdOf(t),
  };
}

function taskFromRow(r: Row): Task {
  return {
    id: String(r.id),
    meetingId: String(r.meeting_id),
    title: String(r.title),
    ownerId: (r.owner_id as string | null) ?? null,
    ownerName: String(r.owner_name),
    dueDate: (r.due_date as string | null) ?? null,
    priority: Number(r.priority),
    quote: String(r.quote),
    confidence: Number(r.confidence),
    status: r.status as Task['status'],
    recurring: Boolean(r.recurring),
    evidence: (r.evidence as string | null) ?? null,
    reminderCount: Number(r.reminder_count ?? 0),
    lastNudgeAt: (r.last_nudge_at as string | null) ?? null,
    escalatedAt: (r.escalated_at as string | null) ?? null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    workspaceId: typeof r.workspace_id === 'string' ? r.workspace_id : 'w_demo',
  };
}

function eventToRow(e: TaskEvent): Row {
  return {
    id: e.id,
    task_id: e.taskId,
    type: e.type,
    actor: e.actor,
    note: e.note,
    at: e.at,
  };
}

function eventFromRow(r: Row): TaskEvent {
  return {
    id: String(r.id),
    taskId: String(r.task_id),
    type: r.type as TaskEvent['type'],
    actor: String(r.actor),
    note: String(r.note),
    at: String(r.at),
  };
}

function approvalToRow(a: Approval): Row {
  return {
    id: a.id,
    kind: a.kind,
    task_id: a.taskId,
    to_email: a.to,
    proposed_due_date: a.proposedDueDate,
    subject: a.subject,
    body: a.body,
    status: a.status,
    created_at: a.createdAt,
    decided_at: a.decidedAt,
  };
}

function approvalFromRow(r: Row): Approval {
  return {
    id: String(r.id),
    kind: r.kind as Approval['kind'],
    taskId: String(r.task_id),
    to: String(r.to_email),
    proposedDueDate: (r.proposed_due_date as string | null) ?? null,
    subject: String(r.subject),
    body: String(r.body),
    status: r.status as Approval['status'],
    createdAt: String(r.created_at),
    decidedAt: (r.decided_at as string | null) ?? null,
  };
}

function approvalKey(a: Approval): string {
  return `${a.taskId}:${a.kind}`;
}

/**
 * Reconciles a save snapshot with the stored approvals after a pending-index
 * conflict. A stored pending approval wins over an incoming duplicate; rows
 * with the same id still use the incoming version.
 */
export function reconcileApprovals(existing: Approval[], incoming: Approval[]): Approval[] {
  const incomingById = new Map(incoming.map((a) => [a.id, a]));
  const storedPending = new Map<string, Approval>();

  for (const a of existing) {
    if (a.status !== 'pending') continue;
    const next = incomingById.get(a.id);
    if (next && next.status !== 'pending') continue;
    const key = approvalKey(a);
    if (!storedPending.has(key)) storedPending.set(key, a);
  }

  const result: Approval[] = [];
  const seenIds = new Set<string>();
  const pendingKeys = new Set<string>();

  for (const a of incoming) {
    if (seenIds.has(a.id)) continue;
    if (a.status === 'pending') {
      const key = approvalKey(a);
      const held = storedPending.get(key);
      if (held && held.id !== a.id) continue;
      if (pendingKeys.has(key)) continue;
      pendingKeys.add(key);
    }
    result.push(a);
    seenIds.add(a.id);
  }

  for (const [key, a] of storedPending) {
    if (seenIds.has(a.id)) continue;
    const hasReplacement = incoming.some(
      (x) => x.status === 'pending' && approvalKey(x) === key
    );
    if (hasReplacement) {
      result.push(a);
      seenIds.add(a.id);
    }
  }

  return result;
}

/**
 * Supabase sebagai penyimpanan produksi.
 *
 * shortcut: `save` menulis seluruh snapshot (upsert semua baris, hapus yang
 * hilang) dan tidak atomik. Cukup untuk skala demo (puluhan baris, satu
 * pengguna). Pecah menjadi repository per tabel + RPC transaksional saat data
 * melewati ribuan baris atau ada lebih dari satu penulis bersamaan.
 */
export function createSupabaseStore(
  client: SupabaseClient = createClient(
    process.env.SUPABASE_URL as string,
    process.env.SUPABASE_SERVICE_ROLE_KEY as string,
    { auth: { persistSession: false } }
  )
): Store {
  async function readAll(): Promise<Db> {
    const [workspaces, people, meetings, tasks, events, approvals] = await Promise.all([
      client.from('workspaces').select('*').order('created_at', { ascending: true }),
      client.from('people').select('*'),
      client.from('meetings').select('*').order('created_at', { ascending: false }),
      client.from('tasks').select('*').order('created_at', { ascending: false }),
      client.from('events').select('*').order('at', { ascending: true }),
      client.from('approvals').select('*').order('created_at', { ascending: true }),
    ]);

    for (const result of [workspaces, people, meetings, tasks, events, approvals]) {
      if (result.error) throw new Error(`[db] ${result.error.message}`);
    }

    return {
      workspaces: (workspaces.data ?? []).map(workspaceFromRow),
      people: (people.data ?? []).map(personFromRow),
      meetings: (meetings.data ?? []).map(meetingFromRow),
      tasks: (tasks.data ?? []).map(taskFromRow),
      events: (events.data ?? []).map(eventFromRow),
      approvals: (approvals.data ?? []).map(approvalFromRow),
    };
  }

  function storeError(
    operation: 'upsert' | 'prune',
    table: Table,
    error: { message: string; code?: string }
  ): StoreError {
    const wrapped = new Error(`[db] ${operation} ${table}: ${error.message}`) as StoreError;
    wrapped.code = error.code;
    wrapped.table = table;
    return wrapped;
  }

  function isApprovalConflict(error: unknown): boolean {
    return (
      error instanceof Error &&
      (error as StoreError).code === '23505' &&
      (error as StoreError).table === 'approvals'
    );
  }

  async function upsertRows(table: Table, rows: Row[]): Promise<void> {
    if (rows.length === 0) return;
    const { error } = await client.from(table).upsert(rows, { onConflict: 'id' });
    if (error) throw storeError('upsert', table, error);
  }

  async function pruneRows(table: Table, ids: string[]): Promise<void> {
    const query = client.from(table).delete();
    const { error } =
      ids.length > 0
        ? await query.not('id', 'in', `(${ids.join(',')})`)
        : await query.not('id', 'is', null);
    if (error) throw storeError('prune', table, error);
  }

  async function replace(table: Table, rows: Row[]): Promise<void> {
    await upsertRows(table, rows);
    await pruneRows(table, rows.map((row) => String(row.id)));
  }

  async function replaceApprovals(approvals: Approval[]): Promise<void> {
    const rows = approvals.map(approvalToRow);
    // Retire decided rows first so a replacement pending row can use the
    // partial unique key without a 23505.
    await upsertRows('approvals', rows.filter((row) => row.status !== 'pending'));
    await upsertRows('approvals', rows.filter((row) => row.status === 'pending'));
    await pruneRows('approvals', rows.map((row) => String(row.id)));
  }

  async function readApprovals(): Promise<Approval[]> {
    const { data, error } = await client
      .from('approvals')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw new Error(`[db] read approvals: ${error.message}`);
    return (data ?? []).map(approvalFromRow);
  }

  async function saveApprovals(approvals: Approval[]): Promise<void> {
    try {
      await replaceApprovals(approvals);
    } catch (error) {
      if (!isApprovalConflict(error)) throw error;
      // Keep the stored pending approval, drop the duplicate from the stale
      // snapshot, and retry once.
      const existing = await readApprovals();
      await replaceApprovals(reconcileApprovals(existing, approvals));
    }
  }

  return {
    async get() {
      const db = await readAll();
      if (db.people.length === 0) {
        const seed = defaultSeed();
        await this.save(seed);
        return seed;
      }
      return db;
    },

    async save(db: Db) {
      const workspaceRows = (db.workspaces ?? [defaultWorkspace()]).map(workspaceToRow);
      await upsertRows('workspaces', workspaceRows);
      await replace('people', db.people.map(personToRow));
      await replace('meetings', db.meetings.map(meetingToRow));
      await replace('tasks', db.tasks.map(taskToRow));
      await replace('events', db.events.map(eventToRow));
      await saveApprovals(db.approvals);
      // Prune workspaces last so FK dari people/meetings/tasks sudah bersih.
      await pruneRows('workspaces', workspaceRows.map((row) => String(row.id)));
    },

    async reset() {
      for (const table of [...TABLES].reverse()) {
        const { error } = await client.from(table).delete().not('id', 'is', null);
        if (error) throw new Error(`[db] reset ${table}: ${error.message}`);
      }
      await this.save(defaultSeed());
    },
  };
}
