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
