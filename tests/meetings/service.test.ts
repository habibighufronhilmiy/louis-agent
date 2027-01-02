import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSeed } from '@/lib/seed';
import { currentUser } from '@/lib/session';
import type { Db, Task } from '@/lib/types';

let memoryDb: Db;

vi.mock('@/lib/db', () => ({
  getDb: async (): Promise<Db> => memoryDb,
  mutate: async <T,>(fn: (db: Db) => T | Promise<T>): Promise<T> => fn(memoryDb),
}));

vi.mock('@/lib/ai/router', () => ({
  extractWithModel: async () => null,
  summarizeWithModel: async () => null,
}));

const { approveDrafts, createMeeting, extractMeeting, saveMeetingNotes } = await import(
  '@/features/meetings/service'
);

function makeDraftTask(overrides: Partial<Task> & Pick<Task, 'id' | 'meetingId'>): Task {
  return {
    title: 'Usulan tugas',
    ownerId: 'p_rani',
    ownerName: 'Rani Kusuma',
    dueDate: '2026-12-15',
    priority: 2,
    quote: 'Rani tolong kirim draf laporan evaluasi sebelum Selasa.',
    confidence: 0.85,
    status: 'draft',
    recurring: false,
    evidence: null,
    reminderCount: 0,
    lastNudgeAt: null,
    escalatedAt: null,
    createdAt: '2026-12-09T03:00:00.000Z',
    updatedAt: '2026-12-09T03:00:00.000Z',
    ...overrides,
  };
}

describe('meetings service', () => {
  beforeEach(() => {
    memoryDb = structuredClone(defaultSeed());
  });

  it('saves live notes with fallback summary and extracts unapproved meetings', async () => {
    const id = await createMeeting({ title: 'Sync', date: '2026-12-09', transcript: '' });
    const transcript =
      'Rani tolong kirim laporan penjualan sebelum Jumat. Budi siapkan slide demo.';
    const result = await saveMeetingNotes(id, `  ${transcript}  `);

    expect(result.ok).toBe(true);
    const meeting = memoryDb.meetings.find((m) => m.id === id)!;
    expect(meeting.transcript).toBe(transcript);
    expect(meeting.summary).toContain('Ringkasan otomatis (tanpa model)');
    expect(meeting.status).toBe('extracted');
  });

  it('rejects short notes and leaves approved meetings untouched', async () => {
    const id = await createMeeting({ title: 'Sync', date: '2026-12-09', transcript: '' });
    expect((await saveMeetingNotes(id, 'terlalu pendek')).ok).toBe(false);

    const meeting = memoryDb.meetings.find((m) => m.id === id)!;
    meeting.status = 'approved';
    const result = await saveMeetingNotes(id, 'Rani tolong kirim laporan penjualan sebelum Jumat.');
    expect(result.ok).toBe(true);
    expect(memoryDb.meetings.find((m) => m.id === id)!.status).toBe('approved');
  });

  it('creates a drafted meeting at the front of the list and enforces length caps', async () => {
    const id = await createMeeting({
      title: 'T'.repeat(150),
      date: '2026-12-09',
      transcript: 'X'.repeat(41_000),
    });

    const created = memoryDb.meetings[0];
    expect(created.id).toBe(id);
    expect(created.status).toBe('drafted');
    expect(created.trace).toEqual([]);
    expect(created.title).toHaveLength(120);
    expect(created.transcript).toHaveLength(40_000);
  });

  it('throws when extracting an unknown meeting id', async () => {
    await expect(extractMeeting('m_missing')).rejects.toThrow('Rapat tidak ditemukan');
  });

  it('extracts drafts with 4-step trace and replaces prior drafts on re-run without touching other meetings', async () => {
    const otherMeetingTasksBefore = memoryDb.tasks.filter((t) => t.meetingId !== 'm_03').length;

    const firstCount = await extractMeeting('m_03');
    expect(firstCount).toBeGreaterThan(0);

    const meeting = memoryDb.meetings.find((m) => m.id === 'm_03')!;
    expect(meeting.status).toBe('extracted');
    expect(meeting.trace).toHaveLength(4);

    const firstDraftIds = memoryDb.tasks
      .filter((t) => t.meetingId === 'm_03' && t.status === 'draft')
      .map((t) => t.id);
    expect(firstDraftIds).toHaveLength(firstCount);

    for (const draftId of firstDraftIds) {
      expect(
        memoryDb.events.some(
          (e) => e.taskId === draftId && e.type === 'created' && e.actor === 'louis'
        )
      ).toBe(true);
    }

    const secondCount = await extractMeeting('m_03');
    const secondDrafts = memoryDb.tasks.filter((t) => t.meetingId === 'm_03' && t.status === 'draft');
    expect(secondDrafts).toHaveLength(secondCount);
    expect(secondDrafts.every((t) => !firstDraftIds.includes(t.id))).toBe(true);
    expect(memoryDb.tasks.filter((t) => t.meetingId !== 'm_03')).toHaveLength(
      otherMeetingTasksBefore
    );
  });

  it('rejects the entire gate 1 batch atomically if any kept low-confidence draft is unconfirmed', async () => {
    const meeting = memoryDb.meetings.find((m) => m.id === 'm_03')!;
    meeting.status = 'extracted';

    const high = makeDraftTask({ id: 't_high', meetingId: 'm_03', confidence: 0.9, title: 'Tugas pasti' });
    const low = makeDraftTask({ id: 't_low', meetingId: 'm_03', confidence: 0.45, title: 'Tugas ragu' });
    memoryDb.tasks.unshift(high, low);
    const eventsBefore = memoryDb.events.length;

    const result = await approveDrafts('m_03', [
      { id: 't_high', keep: true, confirm: false, title: 'Tugas pasti', ownerId: 'p_rani', dueDate: '2026-12-15' },
      { id: 't_low', keep: true, confirm: false, title: 'Tugas ragu', ownerId: 'p_bagas', dueDate: '2026-12-16' },
    ]);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('Tugas ragu');
    }
    expect(high.status).toBe('draft');
    expect(low.status).toBe('draft');
    expect(meeting.status).toBe('extracted');
    expect(memoryDb.events).toHaveLength(eventsBefore);
  });

  it('approves assigned, unassigned, confirmed low-confidence, and dropped drafts in gate 1', async () => {
    const meeting = memoryDb.meetings.find((m) => m.id === 'm_03')!;
    meeting.status = 'extracted';

    const assignedDraft = makeDraftTask({ id: 't_a', meetingId: 'm_03', confidence: 0.85 });
    const unassignedLowDraft = makeDraftTask({ id: 't_b', meetingId: 'm_03', confidence: 0.45 });
    const droppedDraft = makeDraftTask({ id: 't_c', meetingId: 'm_03', confidence: 0.4 });
    memoryDb.tasks.unshift(assignedDraft, unassignedLowDraft, droppedDraft);

    const result = await approveDrafts('m_03', [
      {
        id: 't_a',
        keep: true,
        confirm: false,
        title: '  Judul revisi tugas A  ',
        ownerId: 'p_sinta',
        dueDate: '2026-12-18',
      },
      {
        id: 't_b',
        keep: true,
        confirm: true,
        title: 'Tugas tanpa pemilik',
        ownerId: '',
        dueDate: '',
      },
      {
        id: 't_c',
        keep: false,
        confirm: false,
        title: 'Dibuang',
        ownerId: 'p_bagas',
        dueDate: '2026-12-19',
      },
    ]);

    expect(result).toEqual({ ok: true, approved: 2 });
    expect(meeting.status).toBe('approved');

    expect(assignedDraft.status).toBe('assigned');
    expect(assignedDraft.title).toBe('Judul revisi tugas A');
    expect(assignedDraft.ownerId).toBe('p_sinta');
    expect(assignedDraft.ownerName).toBe('Sinta Maharani');
    expect(assignedDraft.dueDate).toBe('2026-12-18');

    expect(unassignedLowDraft.status).toBe('unassigned');
    expect(unassignedLowDraft.ownerId).toBeNull();
    expect(unassignedLowDraft.ownerName).toBe('Belum ditentukan');
    expect(unassignedLowDraft.dueDate).toBeNull();

    expect(droppedDraft.status).toBe('dropped');

    const recentEvents = memoryDb.events.slice(-3);
    expect(recentEvents.map((e) => ({ taskId: e.taskId, type: e.type, actor: e.actor }))).toEqual([
      { taskId: 't_a', type: 'approved', actor: currentUser.name },
      { taskId: 't_b', type: 'approved', actor: currentUser.name },
      { taskId: 't_c', type: 'dropped', actor: currentUser.name },
    ]);
  });
});
