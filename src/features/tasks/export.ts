import { STATUS_LABEL } from '@/lib/format';
import type { Meeting, Task } from '@/lib/types';
import { byDue, isOpen, isOverdue } from './view';

const UTF8_BOM = '\uFEFF';
const FORMULA_PREFIX = /^[=+\-@\t\r]/;
const VALID_FILTERS = new Set(['open', 'overdue', 'done', 'all']);

export type ExportFilterResult =
  | { ok: true; tasks: Task[] }
  | { ok: false; error: string };

/**
 * Menyamakan filter ekspor CSV dengan halaman `/tasks` (default `open`,
 * tidak pernah mengekspor `draft` atau `dropped`, dan menolak nilai tak dikenal).
 */
export function filterExportTasks(
  tasks: Task[],
  rawFilter: string | null,
  now = new Date()
): ExportFilterResult {
  const filter = rawFilter ?? 'open';
  if (!VALID_FILTERS.has(filter)) {
    return {
      ok: false,
      error: 'Filter tidak valid. Gunakan open, overdue, done, atau all.',
    };
  }

  const visible = tasks.filter((t) => t.status !== 'draft' && t.status !== 'dropped');
  const filtered =
    filter === 'open'
      ? visible.filter(isOpen)
      : filter === 'overdue'
        ? visible.filter((t) => isOverdue(t, now))
        : filter === 'done'
          ? visible.filter((t) => t.status === 'done')
          : visible;

  return { ok: true, tasks: filtered };
}

/**
 * Mengamankan sel CSV: mencegah formula injection di spreadsheet dan membungkus
 * nilai yang mengandung koma, kutip ganda, atau baris baru.
 */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (FORMULA_PREFIX.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

const HEADERS = [
  'ID',
  'Judul',
  'Pemilik',
  'Status',
  'Tenggat',
  'Prioritas',
  'Rapat',
  'Pengingat',
  'Berulang',
  'Bukti',
  'Kutipan',
];

export function tasksToCsv(tasks: Task[], meetings: Meeting[] = []): string {
  const meetingTitle = new Map(meetings.map((m) => [m.id, m.title]));
  const sorted = [...tasks].sort(byDue);

  const rows = [
    HEADERS.map(csvCell).join(','),
    ...sorted.map((task) =>
      [
        task.id,
        task.title,
        task.ownerName,
        STATUS_LABEL[task.status] ?? task.status,
        task.dueDate ?? '',
        task.priority,
        meetingTitle.get(task.meetingId) ?? task.meetingId,
        task.reminderCount,
        task.recurring ? 'Ya' : 'Tidak',
        task.evidence ?? '',
        task.quote,
      ]
        .map(csvCell)
        .join(',')
    ),
  ];

  return `${UTF8_BOM}${rows.join('\r\n')}`;
}
