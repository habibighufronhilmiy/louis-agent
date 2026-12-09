import type { TaskStatus } from './types';

export const STATUS_LABEL: Record<TaskStatus, string> = {
  draft: 'Draft',
  unassigned: 'Belum ditugaskan',
  assigned: 'Berjalan',
  nudged: 'Diingatkan',
  overdue: 'Lewat tenggat',
  escalated: 'Dieskalasi',
  blocked: 'Terhambat',
  done: 'Selesai',
  dropped: 'Dibuang',
};

export function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function fmtDateTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function daysBetween(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86_400_000);
}
