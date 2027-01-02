import { describe, expect, it } from 'vitest';
import { runChase } from '@/features/agent/chase';
import type { Db, Task } from '@/lib/types';

function makeDb(overrides: Partial<Task> = {}): Db {
  const task: Task = {
    id: 't1',
    meetingId: 'm1',
    title: 'Kirim revisi copy',
    ownerId: 'p1',
    ownerName: 'Rani Kusuma',
    dueDate: '2026-12-07',
    priority: 2,
    quote: 'Saya kirim revisi copy paling lambat Jumat.',
    confidence: 0.8,
    status: 'assigned',
    recurring: false,
    evidence: null,
    reminderCount: 0,
    lastNudgeAt: null,
    escalatedAt: null,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };

  return {
    people: [
      { id: 'p1', name: 'Rani Kusuma', email: 'rani@test', managerId: 'p2', role: 'member', active: true },
      { id: 'p2', name: 'Dinda Pratiwi', email: 'dinda@test', managerId: null, role: 'pm', active: true },
    ],
    meetings: [],
    tasks: [task],
    events: [],
    approvals: [],
  };
}

const workHour = new Date('2026-12-08T03:00:00Z');

describe('runChase', () => {
  it('membuat usulan, bukan mengirim', () => {
    const db = makeDb();
    const summary = runChase(db, { now: workHour });

    expect(summary.proposed).toBe(1);
    expect(db.approvals).toHaveLength(1);
    expect(db.approvals[0].status).toBe('pending');
    expect(db.approvals[0].kind).toBe('nudge');
    expect(db.tasks[0].status).toBe('assigned');
    expect(db.events.at(-1)?.type).toBe('nudge_proposed');
  });

  it('tidak menggandakan usulan yang masih menunggu', () => {
    const db = makeDb();
    runChase(db, { now: workHour });
    const second = runChase(db, { now: workHour });
    expect(second.proposed).toBe(0);
    expect(db.approvals).toHaveLength(1);
  });

  it('diam di luar jam kerja', () => {
    const db = makeDb();
    const summary = runChase(db, { now: new Date('2026-12-08T14:00:00Z') });
    expect(summary.proposed).toBe(0);
    expect(summary.skipped).toBe('di luar jam kerja');
    expect(db.approvals).toHaveLength(0);
  });

  it('mengarahkan eskalasi ke atasan', () => {
    const db = makeDb({ reminderCount: 1, status: 'nudged', lastNudgeAt: '2026-12-07T10:00:00.000Z' });
    runChase(db, { now: new Date('2026-12-10T03:00:00Z') });
    expect(db.approvals[0].kind).toBe('escalate');
    expect(db.approvals[0].to).toBe('dinda@test');
  });

  it('menghitung hari terlambat dari kalender, bukan pukul 17.00', () => {
    const db = makeDb({
      reminderCount: 1,
      status: 'nudged',
      lastNudgeAt: '2026-12-07T10:00:00.000Z',
    });
    runChase(db, { now: new Date('2026-12-09T03:00:00Z') });
    expect(db.approvals[0].kind).toBe('escalate');
    expect(db.approvals[0].body).toContain('2 hari');
  });

  it('melewati tugas tanpa email pemilik', () => {
    const db = makeDb();
    db.people[0].email = '';
    const summary = runChase(db, { now: workHour });
    expect(summary.proposed).toBe(0);
    expect(summary.details.join(' ')).toContain('tanpa email');
  });
});
