import type { Task } from '@/lib/types';
import { signTaskToken } from '@/lib/token';
import { isOpen } from '@/features/tasks/view';

/**
 * Hanya tugas terbuka yang punya halaman anggota: tugas selesai atau dibuang
 * tidak lagi ditagih, jadi tautannya jangan ditampilkan.
 */
export function memberLink(task: Task): string | null {
  return isOpen(task) ? `/t/${signTaskToken(task.id)}` : null;
}