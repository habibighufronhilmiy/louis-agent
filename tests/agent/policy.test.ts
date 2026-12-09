import { describe, expect, it } from 'vitest';
import { decide, lateDaysFor, POLICY, withinWorkHours } from '@/features/agent/policy';
import type { Task } from '@/lib/types';

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1',
    meetingId: 'm1',
    title: 'Kirim revisi copy',
    ownerId: 'p1',
    ownerName: 'Rani',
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
}

describe('decide', () => {
  it('mengingatkan sekali saat tenggat besok', () => {
    const now = new Date(2026, 11, 6, 10, 0);
    expect(decide(task(), { now, nudgesLastWeek: 0 })?.kind).toBe('nudge');
  });

  it('mengingatkan saat tenggat baru lewat dan belum pernah diingatkan', () => {
    const now = new Date(2026, 11, 8, 10, 0);
    expect(decide(task(), { now, nudgesLastWeek: 0 })?.kind).toBe('nudge');
  });

  it('mengusulkan eskalasi setelah lewat dua hari dan sudah diingatkan', () => {
    const now = new Date(2026, 11, 10, 10, 0);
    const decision = decide(task({ reminderCount: 1 }), { now, nudgesLastWeek: 1 });
    expect(decision?.kind).toBe('escalate');
  });

  it('memakai tanggal Jakarta saat dini hari WIB', () => {
    const now = new Date('2026-12-09T17:30:00Z');
    const decision = decide(task({ reminderCount: 1 }), { now, nudgesLastWeek: 1 });
    expect(decision?.kind).toBe('escalate');
    expect(decision?.reason).toContain('3 hari');
  });

  it('tidak mengusulkan apa pun saat batas pengingat mingguan tercapai', () => {
    const now = new Date(2026, 11, 10, 10, 0);
    expect(decide(task({ reminderCount: 1 }), { now, nudgesLastWeek: 2 })).toBeNull();
  });

  it('menghormati status yang sudah selesai, dibuang, atau masih draft', () => {
    const now = new Date(2026, 11, 20, 10, 0);
    for (const status of ['done', 'dropped', 'draft', 'escalated'] as const) {
      expect(decide(task({ status }), { now, nudgesLastWeek: 0 })).toBeNull();
    }
  });

  it('menaikkan tugas yang dilaporkan terhambat ke manusia, bukan menagih lagi', () => {
    const now = new Date(2026, 11, 6, 10, 0);
    expect(decide(task({ status: 'blocked' }), { now, nudgesLastWeek: 0 })?.kind).toBe('escalate');
  });

  it('mengingatkan tugas tanpa tenggat setelah tiga hari', () => {
    const now = new Date(2026, 11, 10, 10, 0);
    const decision = decide(task({ dueDate: null, createdAt: '2026-12-01T10:00:00.000Z' }), {
      now,
      nudgesLastWeek: 0,
    });
    expect(decision?.kind).toBe('nudge');
  });
});

describe('policy helpers', () => {
  it('hanya mengirim di dalam jam kerja', () => {
    expect(withinWorkHours(new Date('2026-12-07T01:59:00Z'), POLICY)).toBe(false);
    expect(withinWorkHours(new Date('2026-12-07T02:00:00Z'), POLICY)).toBe(true);
    expect(withinWorkHours(new Date('2026-12-07T09:59:00Z'), POLICY)).toBe(true);
    expect(withinWorkHours(new Date('2026-12-07T10:00:00Z'), POLICY)).toBe(false);
  });

  it('menghitung hari terlambat dari tanggal kalender Jakarta', () => {
    expect(lateDaysFor('2026-12-07', new Date('2026-12-09T04:00:00Z'))).toBe(2);
    expect(lateDaysFor('2026-12-07', new Date('2026-12-09T16:00:00Z'))).toBe(2);
    expect(lateDaysFor('2026-12-07', new Date('2026-12-09T16:59:59Z'))).toBe(2);
    expect(lateDaysFor('2026-12-07', new Date('2026-12-09T17:30:00Z'))).toBe(3);
  });
});
