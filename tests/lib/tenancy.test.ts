import { describe, expect, it } from 'vitest';
import { defaultSeed } from '@/lib/seed';
import { mergeScoped, scopeDb, workspaceIdsIn, workspaceIdOf } from '@/lib/tenancy';
import type { Db } from '@/lib/types';

function twoWorkspaces(): Db {
  const db = structuredClone(defaultSeed());
  db.workspaces = [
    ...(db.workspaces ?? []),
    { id: 'w_other', name: 'Agensi Lain', createdAt: '2026-12-20T00:00:00.000Z' },
  ];
  db.people.push({
    id: 'p_other_pm',
    name: 'PM Lain',
    email: 'pm@lain.id',
    managerId: null,
    role: 'pm',
    active: true,
    workspaceId: 'w_other',
  });
  db.meetings.push({
    id: 'm_other',
    title: 'Rapat Lain',
    date: '2026-12-20',
    transcript: 'Rapat milik workspace lain yang tidak boleh terlihat.',
    status: 'drafted',
    trace: [],
    createdAt: '2026-12-20T00:00:00.000Z',
    workspaceId: 'w_other',
  });
  db.tasks.push({
    id: 't_other',
    meetingId: 'm_other',
    title: 'Tugas Lain',
    ownerId: 'p_other_pm',
    ownerName: 'PM Lain',
    dueDate: '2026-12-25',
    priority: 2,
    quote: 'Saya kerjakan tugas lain.',
    confidence: 1,
    status: 'assigned',
    recurring: false,
    evidence: null,
    reminderCount: 0,
    lastNudgeAt: null,
    escalatedAt: null,
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-20T00:00:00.000Z',
    workspaceId: 'w_other',
  });
  db.events.push({
    id: 'e_other',
    taskId: 't_other',
    type: 'created',
    actor: 'louis',
    note: 'Milik workspace lain',
    at: '2026-12-20T00:00:00.000Z',
  });
  return db;
}

describe('workspace tenancy', () => {
  it('treats legacy records without workspaceId as the demo workspace', () => {
    expect(workspaceIdOf({})).toBe('w_demo');
    expect(scopeDb(defaultSeed(), 'w_demo').people.length).toBeGreaterThan(0);
  });

  it('scopes people, meetings, tasks, events, and approvals to one workspace', () => {
    const raw = twoWorkspaces();
    const demo = scopeDb(raw, 'w_demo');
    const other = scopeDb(raw, 'w_other');

    expect(demo.people.some((p) => p.id === 'p_other_pm')).toBe(false);
    expect(demo.meetings.some((m) => m.id === 'm_other')).toBe(false);
    expect(other.people.map((p) => p.id)).toEqual(['p_other_pm']);
    expect(other.meetings.map((m) => m.id)).toEqual(['m_other']);
    expect(other.tasks.map((t) => t.id)).toEqual(['t_other']);
    expect(other.events.map((e) => e.id)).toEqual(['e_other']);
    expect(demo.events.some((e) => e.id === 'e_other')).toBe(false);
    expect(workspaceIdsIn(raw)).toEqual(expect.arrayContaining(['w_demo', 'w_other']));
  });

  it('merges scoped changes without deleting another workspace', () => {
    const raw = twoWorkspaces();
    const scoped = scopeDb(raw, 'w_other');
    scoped.tasks[0].status = 'done';
    scoped.events.push({
      id: 'e_new',
      taskId: 't_other',
      type: 'closed',
      actor: 'PM Lain',
      note: 'Selesai',
      at: '2026-12-21T00:00:00.000Z',
    });
    mergeScoped(raw, scoped, 'w_other');

    expect(raw.tasks.find((t) => t.id === 't_other')?.status).toBe('done');
    expect(raw.events.some((e) => e.id === 'e_new')).toBe(true);
    // workspace demo tidak tersentuh
    expect(raw.tasks.some((t) => t.id === 't_01')).toBe(true);
    expect(raw.people.some((p) => p.id === 'p_dinda')).toBe(true);
    expect(raw.workspaces?.map((w) => w.id)).toEqual(expect.arrayContaining(['w_demo', 'w_other']));
  });
});
