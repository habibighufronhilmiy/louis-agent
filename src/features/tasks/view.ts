import type { Task } from '@/lib/types';
import { OPEN_STATUSES } from '@/lib/types';

export function isOverdue(task: Task, now = new Date()): boolean {
  if (!task.dueDate) return false;
  if (!OPEN_STATUSES.includes(task.status)) return false;
  return new Date(`${task.dueDate}T23:59:59`) < now;
}

export function byDue(a: Task, b: Task): number {
  const da = a.dueDate ? new Date(`${a.dueDate}T12:00:00`).getTime() : Number.MAX_SAFE_INTEGER;
  const db = b.dueDate ? new Date(`${b.dueDate}T12:00:00`).getTime() : Number.MAX_SAFE_INTEGER;
  return da - db;
}

export function isOpen(task: Task): boolean {
  return OPEN_STATUSES.includes(task.status);
}

export type DueTone = 'danger' | 'today' | 'neutral';

const STATUS_WORD: Record<Task['status'], string> = {
  draft: 'usulan',
  unassigned: 'belum ditugaskan',
  assigned: 'berjalan',
  nudged: 'diingatkan',
  overdue: 'lewat tenggat',
  escalated: 'dieskalasi',
  blocked: 'terhambat',
  done: 'selesai',
  dropped: 'dibuang',
};

export function statusWord(task: Task): string {
  return STATUS_WORD[task.status];
}

/** Label tenggat relatif, karena itu yang dicari saat triase. */
export function dueInfo(
  task: Task,
  now = new Date()
): { label: string; tone: DueTone; date: string | null } {
  if (!task.dueDate) return { label: statusWord(task), tone: 'neutral', date: null };

  const dueDay = new Date(`${task.dueDate}T00:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((dueDay.getTime() - today.getTime()) / 86_400_000);

  const date = dueDay.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

  if (!isOpen(task)) return { label: statusWord(task), tone: 'neutral', date };
  if (days < 0) return { label: `Telat ${Math.abs(days)} hari`, tone: 'danger', date };
  if (days === 0) return { label: 'Hari ini', tone: 'today', date };
  if (days === 1) return { label: 'Besok', tone: 'neutral', date };
  return { label: `${days} hari lagi`, tone: 'neutral', date };
}
