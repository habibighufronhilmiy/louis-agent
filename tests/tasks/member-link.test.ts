import { describe, expect, it } from 'vitest';
import { memberLink } from '@/features/tasks/member-link';
import { verifyTaskToken } from '@/lib/token';
import type { Task } from '@/lib/types';

function makeTask(patch: Partial<Task> = {}): Task {
  return {
    id: 't_link01',
    meetingId: 'm_01',
    title: 'Siapkan aset foto produk',
    ownerId: 'p_rani',
    ownerName: 'Rani',
    dueDate: '2026-12-20',
    priority: 2,
    quote: 'Rani siapkan aset foto produk minggu depan.',
    confidence: 0.9,
    status: 'assigned',
    recurring: false,
    evidence: null,
    reminderCount: 0,
    lastNudgeAt: null,
    escalatedAt: null,
    createdAt: '2026-12-08T09:00:00+07:00',
    updatedAt: '2026-12-08T09:00:00+07:00',
    ...patch,
  };
}

describe('tautan halaman anggota di /tasks', () => {
  it('token mengembalikan id tugas yang benar', () => {
    const link = memberLink(makeTask({ id: 't_xyz789' })) ?? '';
    expect(link.startsWith('/t/')).toBe(true);
    expect(verifyTaskToken(link.slice('/t/'.length))).toEqual({ taskId: 't_xyz789', role: 'member' });
  });

  it.each(['unassigned', 'assigned', 'nudged', 'escalated', 'blocked'] as const)(
    'tugas %s masih bisa dibuka pemiliknya',
    (status) => {
      expect(memberLink(makeTask({ status }))).not.toBeNull();
    }
  );

  it.each(['draft', 'done', 'dropped'] as const)(
    'tugas %s tidak lagi punya tautan anggota',
    (status) => {
      expect(memberLink(makeTask({ status }))).toBeNull();
    }
  );
});
