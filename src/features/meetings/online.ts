import { randomBytes } from 'node:crypto';
import { toDateOnlyInJakarta } from '@/lib/date';
import { mutate } from '@/lib/db';
import { sendMail } from '@/lib/email';
import { env } from '@/lib/env';
import { newId, nowIso } from '@/lib/ids';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';
import type { Meeting, Person } from '@/lib/types';

export type OnlineMeetingInput = {
  title: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  attendeeIds: string[];
};

export type CreateOnlineResult =
  | { ok: true; meeting: Meeting }
  | { ok: false; error: string };

export type InviteResult = {
  sent: number;
  failed: number;
  skipped: string;
};

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const JITSI_BASE = 'https://meet.jit.si/louis-';

function isValidDate(date: string): boolean {
  if (!DATE_RE.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return false;
  return toDateOnlyInJakarta(parsed) === date;
}

export function formatMeetingDate(date: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${date}T12:00:00+07:00`));
}

/** Membuat rapat online dengan ruang Jitsi acak yang sulit ditebak. */
export async function createOnlineMeeting(
  input: OnlineMeetingInput,
  workspaceId: string = DEFAULT_WORKSPACE_ID
): Promise<CreateOnlineResult> {
  const title = input.title.trim().slice(0, 120);
  if (title.length < 2) return { ok: false, error: 'Judul rapat minimal 2 karakter' };
  if (!isValidDate(input.date)) return { ok: false, error: 'Tanggal rapat tidak valid' };
  if (!TIME_RE.test(input.startTime)) return { ok: false, error: 'Jam mulai harus format HH:MM' };
  if (
    !Number.isInteger(input.durationMinutes) ||
    input.durationMinutes < 15 ||
    input.durationMinutes > 240
  ) {
    return { ok: false, error: 'Durasi rapat harus 15 sampai 240 menit' };
  }

  const attendeeIds = [...new Set(input.attendeeIds.map((id) => id.trim()).filter(Boolean))];

  return mutate((db) => {
    for (const id of attendeeIds) {
      const person = db.people.find((p) => p.id === id && p.active);
      if (!person) {
        return { ok: false as const, error: 'Peserta tidak dikenal atau nonaktif' };
      }
    }

    let meetingUrl = '';
    do {
      meetingUrl = `${JITSI_BASE}${randomBytes(9).toString('base64url')}`;
    } while (db.meetings.some((m) => m.meetingUrl === meetingUrl));

    const meeting: Meeting = {
      id: newId('m'),
      title,
      date: input.date,
      transcript: '',
      status: 'drafted',
      trace: [],
      createdAt: nowIso(),
      startTime: input.startTime,
      durationMinutes: input.durationMinutes,
      meetingUrl,
      attendeeIds,
      workspaceId,
    };
    db.meetings.unshift(meeting);
    return { ok: true as const, meeting };
  }, workspaceId);
}

export async function attachTranscript(
  meetingId: string,
  transcript: string,
  workspaceId: string = DEFAULT_WORKSPACE_ID
): Promise<{ ok: true } | { ok: false; error: string }> {
  const text = transcript.trim();
  if (text.length < 40) {
    return { ok: false, error: 'Transkrip minimal 40 karakter' };
  }
  return mutate((db) => {
    const meeting = db.meetings.find((m) => m.id === meetingId);
    if (!meeting) return { ok: false as const, error: 'Rapat tidak ditemukan' };
    meeting.transcript = text.slice(0, 40_000);
    return { ok: true as const };
  }, workspaceId);
}

function startInUtc(meeting: Meeting): Date | null {
  if (!meeting.date || !meeting.startTime) return null;
  const date = new Date(`${meeting.date}T${meeting.startTime}:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function icsStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcs(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/[,;]/g, (char) => `\\${char}`);
}

/** Berkas kalender (.ics) untuk rapat online; waktu WIB dikonversi ke UTC. */
export function buildIcs(meeting: Meeting, now: Date = new Date()): string {
  const start = startInUtc(meeting);
  if (!start) throw new Error('Rapat tidak punya jadwal');
  const end = new Date(start.getTime() + (meeting.durationMinutes ?? 60) * 60_000);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Louis//Louis Agent//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${meeting.id}@louis-agent`,
    `DTSTAMP:${icsStamp(now)}`,
    `DTSTART:${icsStamp(start)}`,
    `DTEND:${icsStamp(end)}`,
    `SUMMARY:${escapeIcs(meeting.title)}`,
    `LOCATION:${escapeIcs(meeting.meetingUrl ?? '')}`,
    `DESCRIPTION:${escapeIcs(
      `Rapat online Louis ${meeting.durationMinutes ?? 60} menit. Gabung: ${meeting.meetingUrl ?? ''}`
    )}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.join('\r\n')}\r\n`;
}

export function buildInviteMessage(
  meeting: Meeting,
  attendee: Person,
  organizerName: string,
  siteUrl: string
): { subject: string; body: string } {
  const base = siteUrl.replace(/\/$/, '');
  const when = `${formatMeetingDate(meeting.date)} pukul ${meeting.startTime ?? '-'} WIB (${meeting.durationMinutes ?? 60} menit)`;
  return {
    subject: `Undangan rapat online: ${meeting.title}`,
    body: [
      `Halo ${attendee.name},`,
      '',
      `${organizerName} mengundang Anda ke rapat online.`,
      '',
      `Judul: ${meeting.title}`,
      `Waktu: ${when}`,
      `Ruang video: ${meeting.meetingUrl ?? ''}`,
      `Tambah ke kalender: ${base}/meetings/${meeting.id}/ics`,
      '',
      'Buka ruang lewat browser; tidak perlu memasang aplikasi.',
      '',
      '— Louis',
    ].join('\n'),
  };
}

/** Mengirim undangan lewat Brevo; tanpa kunci email, kembalikan alasan jujur. */
export async function sendOnlineInvites(
  meeting: Meeting,
  people: Person[],
  organizerName: string,
  siteUrl: string = env.siteUrl
): Promise<InviteResult> {
  const recipients = (meeting.attendeeIds ?? [])
    .map((id) => people.find((p) => p.id === id))
    .filter((p): p is Person => Boolean(p && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email)));

  if (recipients.length === 0) {
    return { sent: 0, failed: 0, skipped: 'tidak ada peserta dengan email' };
  }
  if (!env.brevoKey) {
    return { sent: 0, failed: 0, skipped: 'BREVO_API_KEY kosong' };
  }

  let sent = 0;
  let failed = 0;
  for (const person of recipients) {
    const message = buildInviteMessage(meeting, person, organizerName, siteUrl);
    const result = await sendMail({ to: person.email, ...message });
    if (result.delivered) sent += 1;
    else failed += 1;
  }
  return { sent, failed, skipped: '' };
}
