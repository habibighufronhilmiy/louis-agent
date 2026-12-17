import { toDateOnlyInJakarta } from '@/lib/date';
import { sendMail } from '@/lib/email';
import { env } from '@/lib/env';
import { OPEN_STATUSES, type Db, type Person } from '@/lib/types';

const JAKARTA_WEEKDAY = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Jakarta',
  weekday: 'long',
});

export type WeeklyDigest = {
  since: string;
  today: string;
  done: number;
  overdue: number;
  blocked: number;
  escalated: number;
  pendingApprovals: number;
  text: string;
};

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function isDigestDay(now: Date): boolean {
  return JAKARTA_WEEKDAY.format(now) === 'Monday';
}

/** Email PM aktif yang bisa menerima; alamat .test dilewati karena bukan kotak surat nyata. */
export function digestRecipients(people: Person[], extraEmail = ''): string[] {
  const emails = new Set<string>();
  for (const person of people) {
    if (person.active === false || person.role !== 'pm') continue;
    const email = person.email.trim().toLowerCase();
    if (EMAIL_RE.test(email) && !email.endsWith('.test')) emails.add(email);
  }
  const extra = extraEmail.trim().toLowerCase();
  if (EMAIL_RE.test(extra)) emails.add(extra);
  return [...emails];
}

/** Ringkasan deterministik dari data; tidak memakai model. */
export function buildWeeklyDigest(db: Db, now: Date = new Date()): WeeklyDigest {
  const sinceDate = new Date(now.getTime() - 7 * 86_400_000);
  const since = toDateOnlyInJakarta(sinceDate);
  const today = toDateOnlyInJakarta(now);

  const done = db.tasks.filter(
    (t) => t.status === 'done' && toDateOnlyInJakarta(new Date(t.updatedAt)) >= since
  ).length;
  const open = db.tasks.filter((t) => OPEN_STATUSES.includes(t.status));
  const overdue = open.filter((t) => Boolean(t.dueDate) && (t.dueDate as string) < today).length;
  const blocked = open.filter((t) => t.status === 'blocked').length;
  const escalated = open.filter((t) => t.status === 'escalated').length;
  const pendingApprovals = db.approvals.filter((a) => a.status === 'pending').length;

  const lines = [
    `Ringkasan mingguan Louis (${since} sampai ${today})`,
    '',
    `- Selesai minggu ini: ${done} tugas`,
    `- Lewat tenggat: ${overdue} tugas`,
    `- Terhambat: ${blocked} tugas`,
    `- Dieskalasi: ${escalated} tugas`,
    `- Menunggu persetujuan: ${pendingApprovals} usulan`,
    '',
    `Buka dasbor: ${env.siteUrl.replace(/\/$/, '')}`,
  ];

  return {
    since,
    today,
    done,
    overdue,
    blocked,
    escalated,
    pendingApprovals,
    text: lines.join('\n'),
  };
}

export async function maybeSendWeeklyDigest(
  db: Db,
  now: Date = new Date()
): Promise<{ sent: boolean; reason: string; recipients: string[] }> {
  if (!isDigestDay(now)) return { sent: false, reason: 'bukan hari ringkasan', recipients: [] };
  if (!env.brevoKey) return { sent: false, reason: 'BREVO_API_KEY kosong', recipients: [] };

  const recipients = digestRecipients(db.people, env.digestEmail);
  if (recipients.length === 0) {
    return { sent: false, reason: 'tidak ada email PM aktif', recipients: [] };
  }

  // shortcut: cron Senin berjalan sekali sehari; kirim ulang bila cron dipanggil
  // manual di hari yang sama. Tambah kunci idempoten bila cron jadi lebih sering.
  const digest = buildWeeklyDigest(db, now);
  let delivered = 0;
  for (const to of recipients) {
    const result = await sendMail({
      to,
      subject: 'Ringkasan mingguan tindak lanjut rapat',
      body: digest.text,
    });
    if (result.delivered) delivered += 1;
  }
  return {
    sent: delivered > 0,
    reason: delivered > 0 ? `terkirim ke ${delivered} penerima` : 'semua pengiriman gagal',
    recipients,
  };
}
