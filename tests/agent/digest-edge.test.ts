import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSeed } from '@/lib/seed';
import type { Db } from '@/lib/types';

const sendMailMock = vi.fn<
  (input: { to: string; subject: string; body: string }) => Promise<{ delivered: boolean; reason: string }>
>();

vi.mock('@/lib/email', () => ({
  sendMail: (input: { to: string; subject: string; body: string }) => sendMailMock(input),
}));

const { countDigest, resetDigestGuard, resolveDigestRecipients, runWeeklyDigest } = await import(
  '@/features/agent/digest'
);

describe('weekly digest edge cases (F2)', () => {
  beforeEach(() => {
    resetDigestGuard();
    sendMailMock.mockReset();
  });

  it('deduplicates trimmed/mixed-case recipients and rejects malformed or uppercase .TEST domains', () => {
    const base = defaultSeed();
    const db: Db = {
      ...base,
      people: [
        { id: 'p1', name: 'Dinda', email: '  Dinda@Agency.ID ', managerId: null, role: 'pm', active: true },
        { id: 'p2', name: 'Demo', email: 'demo@STUDIO.TEST', managerId: null, role: 'pm', active: true },
        { id: 'p3', name: 'Broken', email: 'not-an-email', managerId: null, role: 'pm', active: true },
      ],
    };

    expect(resolveDigestRecipients(db, 'dinda@agency.id')).toEqual(['Dinda@Agency.ID']);
    expect(resolveDigestRecipients(db, '  ops@agency.id  ')).toEqual([
      'Dinda@Agency.ID',
      'ops@agency.id',
    ]);
  });

  it('ignores draft/dropped tasks, decided approvals, and invalid done timestamps in countDigest', () => {
    const now = new Date('2026-12-21T02:00:00.000Z'); // Monday 09:00 WIB
    const db = structuredClone(defaultSeed());
    db.tasks = [
      { ...db.tasks[0], id: 'd1', status: 'draft', dueDate: '2026-12-01' },
      { ...db.tasks[0], id: 'd2', status: 'dropped', dueDate: '2026-12-01' },
      { ...db.tasks[0], id: 'd3', status: 'done', updatedAt: 'not-a-date' },
    ];
    db.approvals = [
      { ...db.approvals[0], id: 'a1', status: 'approved' },
      { ...db.approvals[0], id: 'a2', status: 'rejected' },
    ];

    expect(countDigest(db, now)).toEqual({
      open: 0,
      overdue: 0,
      blocked: 0,
      unassigned: 0,
      doneLastWeek: 0,
      pendingApprovals: 0,
    });
  });

  it('allows retry on the same Monday WIB when the first send attempt fails', async () => {
    const db = structuredClone(defaultSeed());
    const mondayWib = new Date('2026-12-21T02:00:00.000Z');

    sendMailMock.mockResolvedValueOnce({ delivered: false, reason: 'brevo 503' });
    const failed = await runWeeklyDigest(db, { now: mondayWib, digestEmail: 'pm@agency.id' });
    expect(failed.sent).toBe(0);
    expect(failed.skipped).toBe('gagal kirim atau kunci email kosong');

    sendMailMock.mockResolvedValueOnce({ delivered: true, reason: 'terkirim' });
    const retried = await runWeeklyDigest(db, { now: mondayWib, digestEmail: 'pm@agency.id' });
    expect(retried.sent).toBe(1);
    expect(retried.skipped).toBe('');
  });
});
