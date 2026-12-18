import { sendMail } from '@/lib/email';
import { env } from '@/lib/env';
import { toDateOnlyInJakarta } from '@/lib/date';
import { OPEN_STATUSES, type Db, type Person } from '@/lib/types';
import { lateDaysFor } from './policy';

export type DigestCounts = {
  open: number;
  overdue: number;
  blocked: number;
  unassigned: number;
  doneLastWeek: number;
  pendingApprovals: number;
};

export type DigestResult = {
  sent: number;
  skipped: string;
  recipients: string[];
  counts: DigestCounts;
};

const JAKARTA_WEEKDAY = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Jakarta',
  weekday: 'short',
});

export function isMondayInJakarta(now: Date): boolean {
  return JAKARTA_WEEKDAY.format(now) === 'Mon';
}

function isDeliverableEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  if (!clean.includes('@')) return false;
  return !clean.endsWith('.test');
}

function isManagerOrPm(person: Person): boolean {
  const maybeRole = (person as Person & { role?: string }).role;
  if (maybeRole === 'pm') return true;
  return person.managerId === null;
}

export function resolveDigestRecipients(db: Db, overrideEmail?: string): string[] {
  const override = overrideEmail?.trim() ?? '';
  if (override) {
    return isDeliverableEmail(override) ? [override] : [];
  }

  const seen = new Set<string>();
  const recipients: string[] = [];
  for (const person of db.people) {
    if (!isManagerOrPm(person)) continue;
    const email = person.email.trim();
    const key = email.toLowerCase();
    if (!isDeliverableEmail(email) || seen.has(key)) continue;
    seen.add(key);
    recipients.push(email);
  }
  return recipients;
}

export function countDigest(db: Db, now: Date): DigestCounts {
  const weekAgoMs = now.getTime() - 7 * 86_400_000;
  let open = 0;
  let overdue = 0;
  let blocked = 0;
  let unassigned = 0;
  let doneLastWeek = 0;

  for (const task of db.tasks) {
    if (OPEN_STATUSES.includes(task.status)) {
      open += 1;
      if (task.status === 'blocked') blocked += 1;
      if (task.status === 'unassigned') unassigned += 1;
      if (task.dueDate && lateDaysFor(task.dueDate, now) > 0) overdue += 1;
    } else if (task.status === 'done') {
      const updatedMs = new Date(task.updatedAt).getTime();
      if (Number.isFinite(updatedMs) && updatedMs >= weekAgoMs) {
        doneLastWeek += 1;
      }
    }
  }

  const pendingApprovals = db.approvals.filter((a) => a.status === 'pending').length;
  return { open, overdue, blocked, unassigned, doneLastWeek, pendingApprovals };
}

export function buildWeeklyDigest(db: Db, now: Date): {
  subject: string;
  body: string;
  counts: DigestCounts;
} {
  const counts = countDigest(db, now);
  const dateLabel = toDateOnlyInJakarta(now);
  const baseUrl = env.siteUrl.replace(/\/$/, '');

  const subject = `Ringkasan Mingguan Louis (${dateLabel})`;
  const body = [
    `Halo, berikut ringkasan tindak lanjut rapat per Senin ${dateLabel} (WIB):`,
    '',
    `- Tugas terbuka: ${counts.open}`,
    `- Lewat tenggat: ${counts.overdue}`,
    `- Terhambat: ${counts.blocked}`,
    `- Belum ada pemilik: ${counts.unassigned}`,
    `- Selesai 7 hari terakhir: ${counts.doneLastWeek}`,
    `- Menunggu persetujuan (Gate 2): ${counts.pendingApprovals}`,
    '',
    `Lihat daftar tugas: ${baseUrl}/tasks`,
    `Tinjau persetujuan: ${baseUrl}/approvals`,
    '',
    'Louis, agen tindak lanjut rapat',
  ].join('\n');

  return { subject, body, counts };
}

/**
 * Mengirim ringkasan mingguan secara deterministik pada hari Senin WIB.
 * Melewati domain `.test` agar data demo/uji tidak memicu pengiriman nyata.
 */
export async function runWeeklyDigest(
  db: Db,
  options: { now?: Date; digestEmail?: string } = {}
): Promise<DigestResult> {
  const now = options.now ?? new Date();
  const counts = countDigest(db, now);

  if (!isMondayInJakarta(now)) {
    return { sent: 0, skipped: 'bukan hari Senin WIB', recipients: [], counts };
  }

  const recipients = resolveDigestRecipients(db, options.digestEmail ?? env.digestEmail);
  if (recipients.length === 0) {
    return { sent: 0, skipped: 'tidak ada penerima valid', recipients: [], counts };
  }

  const { subject, body } = buildWeeklyDigest(db, now);
  let sent = 0;
  for (const to of recipients) {
    const res = await sendMail({ to, subject, body });
    if (res.delivered) sent += 1;
  }

  return {
    sent,
    skipped: sent === 0 ? 'gagal kirim atau kunci email kosong' : '',
    recipients,
    counts,
  };
}

