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
      { id: 'p1', name: 'Rani Kusuma', email: 'rani@test', managerId: 'p2' },
      { id: 'p2', name: 'Dinda Pratiwi', email: 'dinda@test', managerId: null },
    ],
    meetings: [],
    tasks: [task],
    events: [],
    approvals: [],
  };
}

// 03:00 UTC = 10:00 WIB.
const workHour = new Date('2026-12-08T03:00:00Z');
const lateNight = new Date('2026-12-08T14:00:00Z');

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

  it('pengingat memuat tautan yang bisa dipakai pemilik', () => {
    const db = makeDb();
    runChase(db, { now: workHour });
    const body = db.approvals[0].body;
    expect(body).toMatch(/\/t\/m\./);
    expect(body).toContain('menandai selesai');
  });

  it('eskalasi memberi atasan tautan baca, bukan tautan pemilik', () => {
    const db = makeDb({ reminderCount: 1, status: 'nudged', lastNudgeAt: '2026-12-07T10:00:00.000Z' });
    runChase(db, { now: new Date('2026-12-10T03:00:00Z') });

    const approval = db.approvals[0];
    expect(approval.kind).toBe('escalate');
    expect(approval.to).toBe('dinda@test');
    expect(approval.body).toMatch(/\/t\/v\./);
    expect(approval.body).not.toMatch(/\/t\/m\./);
    expect(approval.body).toContain('hanya untuk melihat');
  });

  it('tidak menggandakan usulan yang masih menunggu', () => {
    const db = makeDb();
    runChase(db, { now: workHour });
    const second = runChase(db, { now: workHour });
    expect(second.proposed).toBe(0);
    expect(db.approvals).toHaveLength(1);
  });

  it('diam di luar jam kerja WIB', () => {
    const db = makeDb();
    const summary = runChase(db, { now: lateNight });
    expect(summary.proposed).toBe(0);
    expect(summary.skipped).toBe('di luar jam kerja');
    expect(db.approvals).toHaveLength(0);
  });

  it('melewati tugas tanpa email pemilik', () => {
    const db = makeDb();
    db.people[0].email = '';
    const summary = runChase(db, { now: workHour });
    expect(summary.proposed).toBe(0);
    expect(summary.details.join(' ')).toContain('tanpa email');
  });
});
