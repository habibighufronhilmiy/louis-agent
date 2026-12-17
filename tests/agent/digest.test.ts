import { describe, expect, it } from 'vitest';
import {
  buildWeeklyDigest,
  digestRecipients,
  isDigestDay,
} from '@/features/agent/digest';
import { defaultSeed } from '@/lib/seed';
import type { Db, Person } from '@/lib/types';

function withDigestData(): Db {
  const db = defaultSeed();
  db.people = [
    ...db.people,
    { id: 'p_pm2', name: 'PM Nyata', email: 'pm@studio.id', managerId: null, role: 'pm', active: true },
    { id: 'p_off', name: 'PM Cuti', email: 'off@studio.id', managerId: null, role: 'pm', active: false },
  ];
  db.tasks.push({
    id: 't_done',
    meetingId: 'm_01',
    title: 'Selesai minggu ini',
    ownerId: 'p_rani',
    ownerName: 'Rani Kusuma',
    dueDate: '2026-12-16',
    priority: 2,
    quote: 'Selesai.',
    confidence: 1,
    status: 'done',
    recurring: false,
    evidence: 'https://bukti.test/1',
    reminderCount: 1,
    lastNudgeAt: null,
    escalatedAt: null,
    createdAt: '2026-12-15T01:00:00.000Z',
    updatedAt: '2026-12-16T01:00:00.000Z',
  });
  db.approvals.push({
    id: 'a_pending',
    kind: 'nudge',
    taskId: 't_01',
    proposedDueDate: null,
    to: 'rani@studio.test',
    subject: 'Pengingat',
    body: 'Isi',
    status: 'pending',
    createdAt: '2026-12-16T01:00:00.000Z',
    decidedAt: null,
  });
  return db;
}

describe('weekly digest', () => {
  it('only runs on Monday in Asia/Jakarta', () => {
    // 2026-12-21 09:00 UTC = Senin 16.00 WIB
    expect(isDigestDay(new Date('2026-12-21T09:00:00Z'))).toBe(true);
    // 2026-12-21 18:00 UTC = Selasa 01.00 WIB
    expect(isDigestDay(new Date('2026-12-21T18:00:00Z'))).toBe(false);
    expect(isDigestDay(new Date('2026-12-17T09:00:00Z'))).toBe(false);
  });

  it('counts done, overdue, blocked, escalated, and pending from data', () => {
    const db = withDigestData();
    const digest = buildWeeklyDigest(db, new Date('2026-12-21T09:00:00Z'));
    expect(digest.today).toBe('2026-12-21');
    expect(digest.done).toBe(2);
    expect(digest.pendingApprovals).toBe(2);
    expect(digest.overdue).toBeGreaterThan(0);
    expect(digest.text).toContain('Ringkasan mingguan Louis');
    expect(digest.text).toContain('Selesai minggu ini: 2 tugas');
    expect(digest.text).toContain('Menunggu persetujuan: 2 usulan');
  });

  it('sends only to active non-.test PM emails plus extra address', () => {
    const people: Person[] = [
      { id: '1', name: 'A', email: 'a@studio.id', managerId: null, role: 'pm', active: true },
      { id: '2', name: 'B', email: 'b@studio.id', managerId: null, role: 'pm', active: false },
      { id: '3', name: 'C', email: 'c@studio.id', managerId: null, role: 'member', active: true },
      { id: '4', name: 'D', email: 'd@studio.test', managerId: null, role: 'pm', active: true },
    ];
    expect(digestRecipients(people, 'juri@louis.id')).toEqual(['a@studio.id', 'juri@louis.id']);
    expect(digestRecipients(people, '')).toEqual(['a@studio.id']);
  });
});
