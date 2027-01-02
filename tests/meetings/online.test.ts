import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSeed } from '@/lib/seed';
import type { Db, Meeting } from '@/lib/types';

let memoryDb: Db;

const mockEnv = {
  brevoKey: '',
  siteUrl: 'https://louis.test',
};
const sendMailMock = vi.fn();

vi.mock('@/lib/db', () => ({
  getDb: async (): Promise<Db> => memoryDb,
  mutate: async <T,>(fn: (db: Db) => T | Promise<T>): Promise<T> => fn(memoryDb),
}));

vi.mock('@/lib/env', () => ({ env: mockEnv }));
vi.mock('@/lib/email', () => ({
  sendMail: (input: { to: string; subject: string; body: string }) => sendMailMock(input),
}));

const {
  attachTranscript,
  buildIcs,
  buildInviteMessage,
  createOnlineMeeting,
  sendOnlineInvites,
} = await import('@/features/meetings/online');

beforeEach(() => {
  memoryDb = structuredClone(defaultSeed());
  mockEnv.brevoKey = '';
  sendMailMock.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('createOnlineMeeting', () => {
  it('creates a Jitsi meeting with schedule and selected attendees', async () => {
    const result = await createOnlineMeeting({
      title: 'Weekly klien Nusa',
      date: '2026-12-25',
      startTime: '10:00',
      durationMinutes: 60,
      attendeeIds: ['p_rani', 'p_bagas'],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.meeting.meetingUrl).toMatch(/^https:\/\/meet\.jit\.si\/louis-[A-Za-z0-9_-]+$/);
    expect(result.meeting.startTime).toBe('10:00');
    expect(result.meeting.durationMinutes).toBe(60);
    expect(result.meeting.attendeeIds).toEqual(['p_rani', 'p_bagas']);
    expect(result.meeting.transcript).toBe('');
    expect(memoryDb.meetings[0].id).toBe(result.meeting.id);
  });

  it('rejects invalid schedule, duration, and inactive/unknown attendees', async () => {
    const base = {
      title: 'Rapat',
      date: '2026-12-25',
      startTime: '10:00',
      durationMinutes: 60,
      attendeeIds: [] as string[],
    };
    expect((await createOnlineMeeting({ ...base, date: '2026-02-30' })).ok).toBe(false);
    expect((await createOnlineMeeting({ ...base, startTime: '25:00' })).ok).toBe(false);
    expect((await createOnlineMeeting({ ...base, durationMinutes: 5 })).ok).toBe(false);
    expect((await createOnlineMeeting({ ...base, attendeeIds: ['p_tidak_ada'] })).ok).toBe(false);

    memoryDb.people[1].active = false;
    const inactive = await createOnlineMeeting({ ...base, attendeeIds: ['p_rani'] });
    expect(inactive.ok).toBe(false);
  });
});

describe('attachTranscript', () => {
  it('rejects short transcripts and stores a valid one on the meeting', async () => {
    const created = await createOnlineMeeting({
      title: 'Rapat',
      date: '2026-12-25',
      startTime: '10:00',
      durationMinutes: 30,
      attendeeIds: [],
    });
    if (!created.ok) throw new Error('gagal membuat rapat');
    const id = created.meeting.id;

    expect((await attachTranscript(id, 'terlalu pendek')).ok).toBe(false);
    const ok = await attachTranscript(id, 'Dinda: Rani, tolong kirim laporan progres besok ya.');
    expect(ok.ok).toBe(true);
    expect(memoryDb.meetings.find((m) => m.id === id)?.transcript).toContain('Rani, tolong kirim');
  });
});

describe('calendar and invitation builders', () => {
  const meeting: Meeting = {
    id: 'm_online',
    title: 'Rapat, klien',
    date: '2026-12-25',
    startTime: '10:00',
    durationMinutes: 60,
    meetingUrl: 'https://meet.jit.si/louis-abc',
    attendeeIds: ['p_rani'],
    transcript: '',
    status: 'drafted',
    trace: [],
    createdAt: '2026-12-24T01:00:00.000Z',
  };

  it('builds an ICS with WIB converted to UTC and escaped text', () => {
    const ics = buildIcs(meeting, new Date('2026-12-24T01:00:00.000Z'));
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('DTSTART:20261225T030000Z');
    expect(ics).toContain('DTEND:20261225T040000Z');
    expect(ics).toContain('SUMMARY:Rapat\\, klien');
    expect(ics).toContain('LOCATION:https://meet.jit.si/louis-abc');
    expect(ics).toContain('DTSTAMP:20261224T010000Z');
  });

  it('builds an invitation with schedule, link, and calendar URL', () => {
    const message = buildInviteMessage(
      meeting,
      { id: 'p_rani', name: 'Rani Kusuma', email: 'rani@studio.test', managerId: 'p_dinda', role: 'member', active: true },
      'Dinda Pratiwi',
      'https://louis.test/'
    );
    expect(message.subject).toContain('Rapat, klien');
    expect(message.body).toContain('Dinda Pratiwi');
    expect(message.body).toContain('25 Des 2026');
    expect(message.body).toContain('10:00 WIB');
    expect(message.body).toContain('https://meet.jit.si/louis-abc');
    expect(message.body).toContain('https://louis.test/meetings/m_online/ics');
  });

  it('skips invites without Brevo key and sends when configured', async () => {
    const skipped = await sendOnlineInvites(meeting, memoryDb.people, 'Dinda');
    expect(skipped.sent).toBe(0);
    expect(skipped.skipped).toBe('BREVO_API_KEY kosong');
    expect(sendMailMock).not.toHaveBeenCalled();

    mockEnv.brevoKey = 'xkeysib_test';
    sendMailMock.mockResolvedValue({ delivered: true, reason: 'terkirim' });
    const sent = await sendOnlineInvites(meeting, memoryDb.people, 'Dinda');
    expect(sent).toEqual({ sent: 1, failed: 0, skipped: '' });
    expect(sendMailMock).toHaveBeenCalledTimes(1);
    expect(sendMailMock.mock.calls[0][0].to).toBe('rani@studio.test');
  });
});
