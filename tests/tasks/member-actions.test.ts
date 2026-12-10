import { beforeEach, describe, expect, it, vi } from 'vitest';
import { runChase } from '@/features/agent/chase';
import { addDays } from '@/lib/date';
import { defaultSeed } from '@/lib/seed';
import { signTaskToken } from '@/lib/token';
import type { Db } from '@/lib/types';

let memoryDb: Db;

vi.mock('@/lib/db', () => ({
  mutate: async <T,>(fn: (db: Db) => T | Promise<T>): Promise<T> => fn(memoryDb),
}));

const { submitTaskStatus } = await import('@/features/tasks/service');

describe('submitTaskStatus (member token flow)', () => {
  beforeEach(() => {
    memoryDb = structuredClone(defaultSeed());
  });

  it('rejects tampered or invalid tokens without mutating data', async () => {
    const beforeEvents = memoryDb.events.length;
    const result = await submitTaskStatus('t_02.invalid-signature', 'done', 'https://doc.test/proof');

    expect(result).toEqual({ ok: false, error: 'Tautan ini tidak bisa dipakai untuk mengubah tugas' });
    expect(memoryDb.events).toHaveLength(beforeEvents);
  });

  it('requires evidence of at least 3 trimmed characters before closing a task', async () => {
    const token = signTaskToken('t_02');
    const task = memoryDb.tasks.find((t) => t.id === 't_02')!;

    expect(await submitTaskStatus(token, 'done', '')).toEqual({
      ok: false,
      error: 'Bukti wajib diisi sebelum menandai selesai',
    });
    expect(await submitTaskStatus(token, 'done', '  ok  ')).toEqual({
      ok: false,
      error: 'Bukti wajib diisi sebelum menandai selesai',
    });
    expect(task.status).toBe('assigned');
  });

  it('rejects unknown tasks and tasks that are already closed', async () => {
    const missingToken = signTaskToken('t_missing');
    expect(await submitTaskStatus(missingToken, 'blocked', 'Menunggu vendor')).toEqual({
      ok: false,
      error: 'Tugas tidak ditemukan',
    });

    const closedToken = signTaskToken('t_08');
    expect(await submitTaskStatus(closedToken, 'done', 'https://doc.test/already-done')).toEqual({
      ok: false,
      error: 'Tugas ini sudah ditutup',
    });
  });

  it('closes an open task with trimmed evidence and logs a closed audit event', async () => {
    const token = signTaskToken('t_02');
    const task = memoryDb.tasks.find((t) => t.id === 't_02')!;

    const result = await submitTaskStatus(token, 'done', '  https://drive.test/foto-produk-final  ');

    expect(result).toEqual({ ok: true });
    expect(task.status).toBe('done');
    expect(task.evidence).toBe('https://drive.test/foto-produk-final');

    const lastEvent = memoryDb.events.at(-1)!;
    expect(lastEvent.taskId).toBe('t_02');
    expect(lastEvent.type).toBe('closed');
    expect(lastEvent.actor).toBe(task.ownerName);
    expect(lastEvent.note).toContain('https://drive.test/foto-produk-final');
  });

  it('marks a task blocked and causes chase scheduler to propose manager escalation', async () => {
    const token = signTaskToken('t_03');
    const task = memoryDb.tasks.find((t) => t.id === 't_03')!;

    const result = await submitTaskStatus(token, 'blocked', 'Vendor belum mengonfirmasi jadwal studio');

    expect(result).toEqual({ ok: true });
    expect(task.status).toBe('blocked');
    expect(task.evidence).toBe('Vendor belum mengonfirmasi jadwal studio');

    const blockedEvent = memoryDb.events.at(-1)!;
    expect(blockedEvent.taskId).toBe('t_03');
    expect(blockedEvent.type).toBe('blocked');
    expect(blockedEvent.actor).toBe(task.ownerName);

    const workNow = new Date();
    workNow.setUTCHours(3, 0, 0, 0);
    runChase(memoryDb, { now: workNow });

    const escalation = memoryDb.approvals.find(
      (a) => a.taskId === 't_03' && a.kind === 'escalate' && a.status === 'pending'
    );
    expect(escalation).toBeDefined();
    expect(escalation?.to).toBe('dinda@studio.test');
  });

  it('extends an existing due date by 3 days and records extension_requested', async () => {
    const token = signTaskToken('t_06');
    const task = memoryDb.tasks.find((t) => t.id === 't_06')!;
    const originalDue = task.dueDate!;

    const result = await submitTaskStatus(token, 'extension', '');

    expect(result).toEqual({ ok: true });
    expect(task.dueDate).toBe(originalDue);

    const approval = memoryDb.approvals.find((a) => a.taskId === 't_06' && a.kind === 'extension')!;
    expect(approval.status).toBe('pending');
    expect(approval.proposedDueDate).toBe(addDays(originalDue, 3));

    const lastEvent = memoryDb.events.at(-1)!;
    expect(lastEvent.taskId).toBe('t_06');
    expect(lastEvent.type).toBe('extension_requested');
    expect(lastEvent.actor).toBe(task.ownerName);
    expect(lastEvent.note).toContain(addDays(originalDue, 3));
  });
});
