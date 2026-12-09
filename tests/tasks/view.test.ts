import { describe, expect, it } from 'vitest';
import { byDue, dueInfo, isOpen, isOverdue, statusWord } from '@/features/tasks/view';
import type { Task } from '@/lib/types';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 't_test',
    meetingId: 'm_01',
    title: 'Tugas uji',
    ownerId: 'p_rani',
    ownerName: 'Rani Kusuma',
    dueDate: '2026-12-10',
    priority: 2,
    quote: 'Rani tolong selesaikan tugas uji paling lambat besok.',
    confidence: 0.85,
    status: 'assigned',
    recurring: false,
    evidence: null,
    reminderCount: 0,
    lastNudgeAt: null,
    escalatedAt: null,
    createdAt: '2026-12-08T03:00:00.000Z',
    updatedAt: '2026-12-08T03:00:00.000Z',
    ...overrides,
  };
}

describe('tasks view helpers', () => {
  const now = new Date(2026, 11, 9, 14, 0, 0);

  it('detects overdue only for open tasks past due date', () => {
    expect(isOverdue(makeTask({ dueDate: '2026-12-08', status: 'assigned' }), now)).toBe(true);
    expect(isOverdue(makeTask({ dueDate: '2026-12-09', status: 'assigned' }), now)).toBe(false);
    expect(isOverdue(makeTask({ dueDate: '2026-12-08', status: 'done' }), now)).toBe(false);
    expect(isOverdue(makeTask({ dueDate: null, status: 'assigned' }), now)).toBe(false);
  });

  it('sorts tasks by earliest due date with null due dates last', () => {
    const tasks = [
      makeTask({ id: 'none', dueDate: null }),
      makeTask({ id: 'late', dueDate: '2026-12-15' }),
      makeTask({ id: 'early', dueDate: '2026-12-07' }),
    ];

    expect(tasks.sort(byDue).map((t) => t.id)).toEqual(['early', 'late', 'none']);
  });

  it('computes relative due labels and tones for triage', () => {
    expect(dueInfo(makeTask({ dueDate: '2026-12-06' }), now)).toMatchObject({
      label: 'Telat 3 hari',
      tone: 'danger',
    });
    expect(dueInfo(makeTask({ dueDate: '2026-12-09' }), now)).toMatchObject({
      label: 'Hari ini',
      tone: 'today',
    });
    expect(dueInfo(makeTask({ dueDate: '2026-12-10' }), now)).toMatchObject({
      label: 'Besok',
      tone: 'neutral',
    });
    expect(dueInfo(makeTask({ dueDate: '2026-12-14' }), now)).toMatchObject({
      label: '5 hari lagi',
      tone: 'neutral',
    });
    expect(dueInfo(makeTask({ dueDate: '2026-12-06', status: 'done' }), now)).toMatchObject({
      label: 'selesai',
      tone: 'neutral',
    });
    expect(dueInfo(makeTask({ dueDate: null, status: 'blocked' }), now)).toEqual({
      label: 'terhambat',
      tone: 'neutral',
      date: null,
    });
  });

  it('classifies open statuses and maps status words accurately', () => {
    expect(isOpen(makeTask({ status: 'assigned' }))).toBe(true);
    expect(isOpen(makeTask({ status: 'blocked' }))).toBe(true);
    expect(isOpen(makeTask({ status: 'done' }))).toBe(false);
    expect(isOpen(makeTask({ status: 'dropped' }))).toBe(false);
    expect(statusWord(makeTask({ status: 'escalated' }))).toBe('dieskalasi');
  });
});
