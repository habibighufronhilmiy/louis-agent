import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSeed } from '@/lib/seed';
import type { Db, Person } from '@/lib/types';

const sendMailMock = vi.fn<
  (input: { to: string; subject: string; body: string }) => Promise<{ delivered: boolean; reason: string }>
>();

vi.mock('@/lib/email', () => ({
  sendMail: (input: { to: string; subject: string; body: string }) => sendMailMock(input),
}));

const {
  buildWeeklyDigest,
  countDigest,
  isMondayInJakarta,
  resetDigestGuard,
  resolveDigestRecipients,
  runWeeklyDigest,
} = await import('@/features/agent/digest');

type PersonWithRole = Person & { role?: 'pm' | 'member'; active?: boolean };

describe('weekly digest (B3)', () => {
  beforeEach(() => {
    resetDigestGuard();
    sendMailMock.mockReset();
    sendMailMock.mockResolvedValue({ delivered: true, reason: 'terkirim' });
  });

  it('checks Monday in Asia/Jakarta regardless of UTC day', () => {
    // 2026-12-20 17:00 UTC = 2026-12-21 00:00 WIB (Monday)
    expect(isMondayInJakarta(new Date('2026-12-20T17:00:00.000Z'))).toBe(true);
    // 2026-12-21 16:59 UTC = 2026-12-21 23:59 WIB (Monday)
    expect(isMondayInJakarta(new Date('2026-12-21T16:59:00.000Z'))).toBe(true);
    // 2026-12-21 17:00 UTC = 2026-12-22 00:00 WIB (Tuesday)
    expect(isMondayInJakarta(new Date('2026-12-21T17:00:00.000Z'))).toBe(false);
  });

  it('skips sending on non-Monday in WIB', async () => {
    const db = defaultSeed();
    const tuesdayWib = new Date('2026-12-22T02:00:00.000Z'); // 09:00 WIB Tuesday
    const res = await runWeeklyDigest(db, { now: tuesdayWib, digestEmail: 'pm@company.id' });

    expect(res.sent).toBe(0);
    expect(res.skipped).toBe('bukan hari Senin WIB');
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it('counts open, overdue, blocked, unassigned, doneLastWeek, and pendingApprovals accurately', () => {
    const now = new Date('2026-12-21T02:00:00.000Z'); // 09:00 WIB Monday
    const db: Db = {
      people: [
        { id: 'p1', name: 'Dinda', email: 'dinda@company.id', managerId: null, role: 'pm', active: true },
      ],
      meetings: [],
      tasks: [
        {
          id: 't1',
          meetingId: 'm1',
          title: 'Overdue assigned',
          ownerId: 'p1',
          ownerName: 'Dinda',
          dueDate: '2026-12-20',
          priority: 1,
          quote: 'Kirim sebelum Minggu.',
          confidence: 0.9,
          status: 'assigned',
          recurring: false,
          evidence: null,
          reminderCount: 0,
          lastNudgeAt: null,
          escalatedAt: null,
          createdAt: '2026-12-10T00:00:00.000Z',
          updatedAt: '2026-12-10T00:00:00.000Z',
        },
        {
          id: 't2',
          meetingId: 'm1',
          title: 'Blocked task',
          ownerId: 'p1',
          ownerName: 'Dinda',
          dueDate: '2026-12-25',
          priority: 2,
          quote: 'Saya kerjakan setelah aset masuk.',
          confidence: 0.9,
          status: 'blocked',
          recurring: false,
          evidence: 'Menunggu vendor',
          reminderCount: 0,
          lastNudgeAt: null,
          escalatedAt: null,
          createdAt: '2026-12-10T00:00:00.000Z',
          updatedAt: '2026-12-18T00:00:00.000Z',
        },
        {
          id: 't3',
          meetingId: 'm1',
          title: 'Unassigned task',
          ownerId: null,
          ownerName: 'Belum ditentukan',
          dueDate: null,
          priority: 2,
          quote: 'Perlu ada yang rapikan dokumen.',
          confidence: 0.8,
          status: 'unassigned',
          recurring: false,
          evidence: null,
          reminderCount: 0,
          lastNudgeAt: null,
          escalatedAt: null,
          createdAt: '2026-12-10T00:00:00.000Z',
          updatedAt: '2026-12-10T00:00:00.000Z',
        },
        {
          id: 't4',
          meetingId: 'm1',
          title: 'Done recently',
          ownerId: 'p1',
          ownerName: 'Dinda',
          dueDate: '2026-12-19',
          priority: 2,
          quote: 'Selesai sebelum akhir pekan.',
          confidence: 0.9,
          status: 'done',
          recurring: false,
          evidence: 'Sudah',
          reminderCount: 0,
          lastNudgeAt: null,
          escalatedAt: null,
          createdAt: '2026-12-10T00:00:00.000Z',
          updatedAt: '2026-12-19T00:00:00.000Z',
        },
        {
          id: 't5',
          meetingId: 'm1',
          title: 'Done two weeks ago',
          ownerId: 'p1',
          ownerName: 'Dinda',
          dueDate: '2026-12-01',
          priority: 2,
          quote: 'Selesai awal bulan.',
          confidence: 0.9,
          status: 'done',
          recurring: false,
          evidence: 'Sudah',
          reminderCount: 0,
          lastNudgeAt: null,
          escalatedAt: null,
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-05T00:00:00.000Z',
        },
      ],
      events: [],
      approvals: [
        {
          id: 'a1',
          kind: 'nudge',
          taskId: 't1',
          proposedDueDate: null,
          to: 'dinda@company.id',
          subject: 'Pengingat',
          body: 'Halo',
          status: 'pending',
          createdAt: '2026-12-20T00:00:00.000Z',
          decidedAt: null,
        },
      ],
    };

    const counts = countDigest(db, now);
    expect(counts).toEqual({
      open: 3,
      overdue: 1,
      blocked: 1,
      unassigned: 1,
      doneLastWeek: 1,
      pendingApprovals: 1,
    });

    const digest = buildWeeklyDigest(db, now);
    expect(digest.subject).toContain('2026-12-21');
    expect(digest.body).toContain('Tugas terbuka: 3');
    expect(digest.body).toContain('Lewat tenggat: 1');
  });

  it('appends DIGEST_EMAIL to active PMs, skips .test/inactive/non-PM, and prevents duplicate sends on the same Monday', async () => {
    const seedDb = defaultSeed();
    expect(resolveDigestRecipients(seedDb)).toEqual([]);
    expect(resolveDigestRecipients(seedDb, 'pm@studio.test')).toEqual([]);
    expect(resolveDigestRecipients(seedDb, 'pm@company.id')).toEqual(['pm@company.id']);

    const people: PersonWithRole[] = [
      { id: 'p1', name: 'Dinda', email: 'dinda@company.id', managerId: null, role: 'pm', active: true },
      { id: 'p2', name: 'Dinda Dup', email: 'DINDA@company.id', managerId: null, role: 'pm', active: true },
      { id: 'p3', name: 'Inactive PM', email: 'oldpm@company.id', managerId: null, role: 'pm', active: false },
      { id: 'p4', name: 'No Manager Member', email: 'freelance@company.id', managerId: null, role: 'member', active: true },
      { id: 'p5', name: 'Rani', email: 'rani@company.id', managerId: 'p1', role: 'member', active: true },
    ];
    const realDb: Db = { ...seedDb, people };

    expect(resolveDigestRecipients(realDb, 'digest@company.id')).toEqual([
      'dinda@company.id',
      'digest@company.id',
    ]);

    const mondayWib = new Date('2026-12-21T02:00:00.000Z');
    const first = await runWeeklyDigest(realDb, { now: mondayWib, digestEmail: 'digest@company.id' });
    expect(first.sent).toBe(2);
    expect(first.recipients).toEqual(['dinda@company.id', 'digest@company.id']);
    expect(sendMailMock).toHaveBeenCalledTimes(2);

    const second = await runWeeklyDigest(realDb, { now: mondayWib, digestEmail: 'digest@company.id' });
    expect(second.sent).toBe(0);
    expect(second.skipped).toBe('sudah dikirim hari ini');
    expect(sendMailMock).toHaveBeenCalledTimes(2);
  });
});
