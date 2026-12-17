import type { Person, Task } from '@/lib/types';

export function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const HEADER = [
  'id',
  'judul',
  'pemilik',
  'email_pemilik',
  'tenggat',
  'status',
  'prioritas',
  'pengingat',
  'keyakinan',
  'kutipan',
  'bukti',
  'dibuat',
  'diperbarui',
];

export function tasksToCsv(tasks: Task[], people: Person[]): string {
  const emails = new Map(people.map((p) => [p.id, p.email]));
  const rows = tasks.map((t) => [
    t.id,
    t.title,
    t.ownerName,
    t.ownerId ? (emails.get(t.ownerId) ?? '') : '',
    t.dueDate ?? '',
    t.status,
    t.priority,
    t.reminderCount,
    t.confidence,
    t.quote,
    t.evidence ?? '',
    t.createdAt,
    t.updatedAt,
  ]);
  return [HEADER, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}
