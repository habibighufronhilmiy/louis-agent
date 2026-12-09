import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Task } from '@/lib/types';

let dir = '';
let mutate: typeof import('@/lib/db').mutate;
let getDb: typeof import('@/lib/db').getDb;
let approveDrafts: typeof import('@/features/meetings/service').approveDrafts;

const draftTask: Task = {
  id: 't_unassigned',
  meetingId: 'm_test',
  title: 'Tugas tanpa pemilik',
  ownerId: null,
  ownerName: 'Belum ditentukan',
  dueDate: null,
  priority: 2,
  quote: 'Tolong rapikan dokumen ini minggu depan.',
  confidence: 0.9,
  status: 'draft',
  recurring: false,
  evidence: null,
  reminderCount: 0,
  lastNudgeAt: null,
  escalatedAt: null,
  createdAt: '2026-12-08T03:00:00.000Z',
  updatedAt: '2026-12-08T03:00:00.000Z',
};

beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'louis-meetings-'));
  process.env.LOUIS_DB_FILE = path.join(dir, 'db.json');
  ({ mutate, getDb } = await import('@/lib/db'));
  ({ approveDrafts } = await import('@/features/meetings/service'));
});

afterAll(async () => {
  delete process.env.LOUIS_DB_FILE;
  if (dir) await rm(dir, { recursive: true, force: true });
});

describe('approveDrafts', () => {
  it('menyimpan tugas tanpa pemilik sebagai unassigned', async () => {
    await mutate((db) => {
      db.tasks.push({ ...draftTask });
    });

    const result = await approveDrafts('m_test', [
      {
        id: draftTask.id,
        keep: true,
        confirm: false,
        title: draftTask.title,
        ownerId: '',
        dueDate: '',
      },
    ]);

    expect(result).toEqual({ ok: true, approved: 1 });
    const db = await getDb();
    expect(db.tasks.find((task) => task.id === draftTask.id)?.status).toBe('unassigned');
  });
});
