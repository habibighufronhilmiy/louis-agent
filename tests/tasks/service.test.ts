import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { submitTaskStatus } from '@/features/tasks/service';
import type { Db, Task } from '@/lib/types';

const state = vi.hoisted(() => ({ db: null as Db | null }));
const token = vi.hoisted(() => ({ role: 'member' as 'member' | 'view', taskId: 't1' }));

vi.mock('@/lib/db', () => ({
  mutate: async (fn: (db: Db) => unknown) => fn(state.db as Db),
}));

vi.mock('@/lib/token', () => ({
  verifyTaskToken: () => ({ taskId: token.taskId, role: token.role }),
}));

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
  vi.setSystemTime(new Date('2026-12-07T17:30:00Z'));
  token.role = 'member';
  token.taskId = 't1';
  state.db = makeDb(makeTask());
});

afterEach(() => {
  vi.useRealTimers();
});

describe('submitTaskStatus', () => {
  it('meminta perpanjangan tanpa langsung mengubah tenggat', async () => {
    const result = await submitTaskStatus('token', 'extension', '');

    expect(result).toEqual({ ok: true });
    expect(state.db?.tasks[0].dueDate).toBeNull();

    const approval = state.db?.approvals[0];
    expect(approval?.kind).toBe('extension');
    expect(approval?.status).toBe('pending');
    expect(approval?.proposedDueDate).toBe('2026-12-11');
    expect(state.db?.events.at(-1)?.type).toBe('extension_requested');
  });

  it('mengusulkan tiga hari dari tenggat yang ada, tanpa mengubahnya', async () => {
    state.db = makeDb(makeTask({ dueDate: '2026-12-10' }));

    const result = await submitTaskStatus('token', 'extension', '');

    expect(result).toEqual({ ok: true });
    expect(state.db?.tasks[0].dueDate).toBe('2026-12-10');
    expect(state.db?.approvals[0]?.proposedDueDate).toBe('2026-12-13');
  });

  it('menolak permintaan perpanjangan ganda yang masih pending', async () => {
    await submitTaskStatus('token', 'extension', '');
    const second = await submitTaskStatus('token', 'extension', '');

    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error).toContain('menunggu persetujuan');
    expect(state.db?.approvals).toHaveLength(1);
  });

  it('menolak tautan peran view', async () => {
    token.role = 'view';
    const result = await submitTaskStatus('token', 'done', 'bukti kerja');

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('tidak bisa dipakai');
    expect(state.db?.tasks[0].status).toBe('assigned');
  });

  it('wajib bukti sebelum menandai selesai', async () => {
    const result = await submitTaskStatus('token', 'done', '');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('Bukti');
  });

  it('mendukung perpanjangan fleksibel 1-7 hari dan menolak di luar rentang', async () => {
    state.db = makeDb(makeTask({ dueDate: '2026-12-10' }));
    const oneDay = await submitTaskStatus('token', 'extension', '', 1);
    expect(oneDay).toEqual({ ok: true });
    expect(state.db?.approvals[0]?.proposedDueDate).toBe('2026-12-11');

    state.db = makeDb(makeTask({ dueDate: '2026-12-10' }));
    const sevenDays = await submitTaskStatus('token', 'extension', '', 7);
    expect(sevenDays).toEqual({ ok: true });
    expect(state.db?.approvals[0]?.proposedDueDate).toBe('2026-12-17');

    for (const invalid of [0, 8, 1.5, Number.NaN]) {
      const res = await submitTaskStatus('token', 'extension', '', invalid);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error).toContain('1 sampai 7 hari');
    }
  });
});
