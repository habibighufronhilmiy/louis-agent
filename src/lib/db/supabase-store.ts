import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { defaultSeed } from '../seed';
import type {
  Approval,
  Db,
  Meeting,
  Person,
  Task,
  TaskEvent,
  TraceStep,
} from '../types';
import type { Store } from './types';

type Row = Record<string, unknown>;

const TABLES = ['people', 'meetings', 'tasks', 'events', 'approvals'] as const;
type Table = (typeof TABLES)[number];

function personToRow(p: Person): Row {
  return { id: p.id, name: p.name, email: p.email, manager_id: p.managerId };
}

function personFromRow(r: Row): Person {
  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    managerId: (r.manager_id as string | null) ?? null,
  };
}

function meetingToRow(m: Meeting): Row {
  return {
    id: m.id,
    title: m.title,
    meeting_date: m.date,
    transcript: m.transcript,
    status: m.status,
    trace: m.trace,
    created_at: m.createdAt,
  };
}

function meetingFromRow(r: Row): Meeting {
  return {
    id: String(r.id),
    title: String(r.title),
    date: String(r.meeting_date),
    transcript: String(r.transcript),
    status: r.status as Meeting['status'],
    trace: (r.trace as TraceStep[]) ?? [],
    createdAt: String(r.created_at),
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
    subject: String(r.subject),
    body: String(r.body),
    status: r.status as Approval['status'],
    createdAt: String(r.created_at),
    decidedAt: (r.decided_at as string | null) ?? null,
  };
}

/**
 * Supabase sebagai penyimpanan produksi.
 *
 * shortcut: `save` menulis seluruh snapshot (upsert semua baris, hapus yang
 * hilang) dan tidak atomik. Cukup untuk skala demo (puluhan baris, satu
 * pengguna). Pecah menjadi repository per tabel + RPC transaksional saat data
 * melewati ribuan baris atau ada lebih dari satu penulis bersamaan.
 */
export function createSupabaseStore(): Store {
  const client: SupabaseClient = createClient(
    process.env.SUPABASE_URL as string,
    process.env.SUPABASE_SERVICE_ROLE_KEY as string,
    { auth: { persistSession: false } }
  );

  async function readAll(): Promise<Db> {
    const [people, meetings, tasks, events, approvals] = await Promise.all([
      client.from('people').select('*'),
      client.from('meetings').select('*').order('created_at', { ascending: false }),
      client.from('tasks').select('*').order('created_at', { ascending: false }),
      client.from('events').select('*').order('at', { ascending: true }),
      client.from('approvals').select('*').order('created_at', { ascending: true }),
    ]);

    for (const result of [people, meetings, tasks, events, approvals]) {
      if (result.error) throw new Error(`[db] ${result.error.message}`);
    }

    return {
      people: (people.data ?? []).map(personFromRow),
      meetings: (meetings.data ?? []).map(meetingFromRow),
      tasks: (tasks.data ?? []).map(taskFromRow),
      events: (events.data ?? []).map(eventFromRow),
      approvals: (approvals.data ?? []).map(approvalFromRow),
    };
  }

  async function replace(table: Table, rows: Row[]): Promise<void> {
    if (rows.length > 0) {
      const { error } = await client.from(table).upsert(rows, { onConflict: 'id' });
      if (error) throw new Error(`[db] upsert ${table}: ${error.message}`);
    }

    const ids = rows.map((row) => String(row.id));
    const query = client.from(table).delete();
    const { error } =
      ids.length > 0 ? await query.not('id', 'in', `(${ids.join(',')})`) : await query.not('id', 'is', null);
    if (error) throw new Error(`[db] prune ${table}: ${error.message}`);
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
      await replace('people', db.people.map(personToRow));
      await replace('meetings', db.meetings.map(meetingToRow));
      await replace('tasks', db.tasks.map(taskToRow));
      await replace('events', db.events.map(eventToRow));
      await replace('approvals', db.approvals.map(approvalToRow));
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
