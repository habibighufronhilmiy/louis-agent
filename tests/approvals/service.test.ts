import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSeed } from '@/lib/seed';
import { currentUser } from '@/lib/session';
import type { Db } from '@/lib/types';

let memoryDb: Db;

const sendMailMock = vi.fn<
  (input: { to: string; subject: string; body: string }) => Promise<{ delivered: boolean; reason: string }>
>();

const mockEnv = {
  resendKey: '',
};

vi.mock('@/lib/db', () => ({
  getDb: async () => memoryDb,
  mutate: async <T,>(fn: (db: Db) => T | Promise<T>): Promise<T> => fn(memoryDb),
}));

vi.mock('@/lib/email', () => ({
  sendMail: (input: { to: string; subject: string; body: string }) => sendMailMock(input),
}));

vi.mock('@/lib/env', () => ({
  env: mockEnv,
}));

const { decideApproval } = await import('@/features/approvals/service');

describe('decideApproval (gate 2)', () => {
  beforeEach(() => {
    memoryDb = structuredClone(defaultSeed());
    mockEnv.resendKey = '';
    sendMailMock.mockReset();
    sendMailMock.mockResolvedValue({ delivered: false, reason: 'RESEND_API_KEY kosong' });
  });

  it('approves a nudge, applies truncated edits, updates task and audit, and returns queued without resend key', async () => {
    const task = memoryDb.tasks.find((t) => t.id === 't_02')!;
    const beforeCount = task.reminderCount;

    memoryDb.approvals.push({
      id: 'a_nudge_1',
      kind: 'nudge',
      taskId: task.id,
      proposedDueDate: null,
      to: 'bagas@studio.test',
      subject: 'Pengingat awal',
      body: 'Isi awal',
      status: 'pending',
      createdAt: '2026-12-09T02:00:00.000Z',
      decidedAt: null,
    });

    const longSubject = 'S'.repeat(240);
    const longBody = 'B'.repeat(4200);
    const result = await decideApproval('a_nudge_1', 'approve', {
      subject: longSubject,
      body: longBody,
    });

    expect(result).toEqual({ outcome: 'queued', reason: 'RESEND_API_KEY kosong' });

    const approval = memoryDb.approvals.find((a) => a.id === 'a_nudge_1')!;
    expect(approval.status).toBe('approved');
    expect(approval.decidedAt).not.toBeNull();
    expect(approval.subject).toHaveLength(200);
    expect(approval.body).toHaveLength(4000);

    expect(task.status).toBe('nudged');
    expect(task.reminderCount).toBe(beforeCount + 1);
    expect(task.lastNudgeAt).not.toBeNull();

    const lastEvent = memoryDb.events.at(-1)!;
    expect(lastEvent.taskId).toBe(task.id);
    expect(lastEvent.type).toBe('nudged');
    expect(lastEvent.actor).toBe(currentUser.name);

    expect(sendMailMock).toHaveBeenCalledTimes(1);
    expect(sendMailMock).toHaveBeenCalledWith({
      to: 'bagas@studio.test',
      subject: approval.subject,
      body: approval.body,
    });
  });

  it('keeps blocked status when a nudge approval is approved', async () => {
    const task = memoryDb.tasks.find((t) => t.id === 't_02')!;
    task.status = 'blocked';

    memoryDb.approvals.push({
      id: 'a_blocked_nudge',
      kind: 'nudge',
      taskId: task.id,
      proposedDueDate: null,
      to: 'bagas@studio.test',
      subject: 'Pengingat tugas terhambat',
      body: 'Mohon update kendala.',
      status: 'pending',
      createdAt: '2026-12-09T02:00:00.000Z',
      decidedAt: null,
    });

    await decideApproval('a_blocked_nudge', 'approve');

    expect(task.status).toBe('blocked');
    expect(task.reminderCount).toBe(1);
    expect(task.lastNudgeAt).not.toBeNull();
  });

  it('approves an escalation and returns sent when email delivery succeeds', async () => {
    mockEnv.resendKey = 're_test_key';
    sendMailMock.mockResolvedValue({ delivered: true, reason: 'terkirim' });

    const result = await decideApproval('a_01', 'approve');

    expect(result).toEqual({ outcome: 'sent', reason: 'terkirim' });

    const approval = memoryDb.approvals.find((a) => a.id === 'a_01')!;
    const task = memoryDb.tasks.find((t) => t.id === approval.taskId)!;
    expect(approval.status).toBe('approved');
    expect(task.status).toBe('escalated');
    expect(task.escalatedAt).not.toBeNull();

    const lastEvent = memoryDb.events.at(-1)!;
    expect(lastEvent.taskId).toBe(task.id);
    expect(lastEvent.type).toBe('escalated');
    expect(lastEvent.actor).toBe(currentUser.name);
    expect(sendMailMock).toHaveBeenCalledTimes(1);
  });

  it('reports failed when resend key is configured and email delivery fails', async () => {
    mockEnv.resendKey = 're_test_key';
    sendMailMock.mockResolvedValue({ delivered: false, reason: 'resend 500' });

    const result = await decideApproval('a_01', 'approve');

    expect(result).toEqual({ outcome: 'failed', reason: 'resend 500' });
    const approval = memoryDb.approvals.find((a) => a.id === 'a_01')!;
    expect(approval.status).toBe('pending');
    const task = memoryDb.tasks.find((t) => t.id === approval.taskId)!;
    expect(task.status).not.toBe('escalated');
    expect(memoryDb.events.at(-1)?.type).toBe('send_failed');
    expect(sendMailMock).toHaveBeenCalledTimes(1);
  });

  it('rejects a pending approval without mutating task status or sending email', async () => {
    const approval = memoryDb.approvals.find((a) => a.id === 'a_01')!;
    const task = memoryDb.tasks.find((t) => t.id === approval.taskId)!;
    const beforeStatus = task.status;
    const beforeReminders = task.reminderCount;
    const beforeEscalatedAt = task.escalatedAt;

    const result = await decideApproval('a_01', 'reject');

    expect(result).toEqual({
      outcome: 'rejected',
      reason: 'Ditolak, tidak ada yang dikirim',
    });
    expect(approval.status).toBe('rejected');
    expect(approval.decidedAt).not.toBeNull();
    expect(task.status).toBe(beforeStatus);
    expect(task.reminderCount).toBe(beforeReminders);
    expect(task.escalatedAt).toBe(beforeEscalatedAt);

    const lastEvent = memoryDb.events.at(-1)!;
    expect(lastEvent.taskId).toBe(task.id);
    expect(lastEvent.type).toBe('dropped');
    expect(lastEvent.actor).toBe(currentUser.name);
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it('returns stale for already-decided or missing approvals without duplicating events', async () => {
    await decideApproval('a_01', 'reject');
    const eventCountAfterFirst = memoryDb.events.length;

    const duplicate = await decideApproval('a_01', 'approve');
    expect(duplicate).toEqual({
      outcome: 'stale',
      reason: 'Persetujuan sudah diproses',
    });

    const missing = await decideApproval('a_nonexistent', 'approve');
    expect(missing).toEqual({
      outcome: 'stale',
      reason: 'Persetujuan sudah diproses',
    });

    expect(memoryDb.events).toHaveLength(eventCountAfterFirst);
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it('records custom PM actor name in audit events when provided', async () => {
    await decideApproval('a_01', 'reject', { actor: 'Habibi Ghufron' });
    expect(memoryDb.events.at(-1)?.actor).toBe('Habibi Ghufron');
  });
});
