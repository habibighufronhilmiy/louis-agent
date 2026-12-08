import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { submitTaskStatus } from '@/features/tasks/service';
import type { Db, Task } from '@/lib/types';

const state = vi.hoisted(() => ({ db: null as Db | null }));

vi.mock('@/lib/db', () => ({
  mutate: async (fn: (db: Db) => unknown) => fn(state.db as Db),
}));

vi.mock('@/lib/token', () => ({
  verifyTaskToken: () => 't1',
}));

vi.mock('@/lib/date', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/date')>();
  return { ...actual, today: () => '2026-12-08' };
});

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1',
    meetingId: 'm1',
    title: 'Kirim revisi',
    ownerId: 'p1',
    ownerName: 'Rani',
    dueDate: null,
    priority: 2,
    quote: 'Saya kirim revisi.',
    confidence: 0.8,
    status: 'assigned',
    recurring: false,
    evidence: null,
    reminderCount: 0,
    lastNudgeAt: null,
    escalatedAt: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeDb(task: Task): Db {
  return { people: [], meetings: [], tasks: [task], events: [], approvals: [] };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-08T00:30:00+07:00'));
  state.db = makeDb(makeTask());
});

afterEach(() => {
  vi.useRealTimers();
});

describe('submitTaskStatus', () => {
  it('extends from the local calendar date when dueDate is null', async () => {
    const result = await submitTaskStatus('token', 'extension', '');

    expect(result).toEqual({ ok: true });
    expect(state.db?.tasks[0].dueDate).toBe('2026-12-11');
    expect(state.db?.events.at(-1)?.type).toBe('extension_requested');
  });

  it('extends from an existing due date unchanged', async () => {
    state.db = makeDb(makeTask({ dueDate: '2026-12-10' }));

    const result = await submitTaskStatus('token', 'extension', '');

    expect(result).toEqual({ ok: true });
    expect(state.db?.tasks[0].dueDate).toBe('2026-12-13');
  });
});
