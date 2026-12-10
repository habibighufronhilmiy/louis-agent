import { signTaskToken, type TokenRole } from '@/lib/token';
import type { Task } from '@/lib/types';

export function taskLink(taskId: string, role: TokenRole = 'member'): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return `${base}/t/${signTaskToken(taskId, role)}`;
}

export function nudgeEmail(task: Task): { subject: string; body: string } {
  return {
    subject: `Pengingat: ${task.title}`,
    body: [
      `Halo ${task.ownerName.split(' ')[0]},`,
      '',
      `Tugas ini belum bertanda selesai: "${task.title}".`,
      task.dueDate ? `Tenggat: ${task.dueDate}.` : 'Tenggat belum ditetapkan.',
      '',
      'Buka tautan berikut untuk menandai selesai, terhambat, atau butuh waktu lebih:',
      taskLink(task.id, 'member'),
      '',
      'Louis, agen tindak lanjut rapat',
    ].join('\n'),
  };
}

/**
 * Atasan hanya mendapat tautan baca. Kalau dia memakai tautan milik pemilik,
 * dia bisa menutup tugas atas nama orang lain, dan itu melanggar aturan.
 */
export function escalationEmail(task: Task, lateDays: number): { subject: string; body: string } {
  return {
    subject: `Eskalasi: ${task.title}`,
    body: [
      'Halo,',
      '',
      `Tugas "${task.title}" untuk ${task.ownerName} sudah lewat tenggat ${lateDays} hari dan sudah diingatkan.`,
      '',
      'Status dan riwayat pengingat bisa dibaca di:',
      taskLink(task.id, 'view'),
      '',
      'Tautan ini hanya untuk melihat. Hanya pemilik tugas yang bisa menutupnya.',
      '',
      'Louis, agen tindak lanjut rapat',
    ].join('\n'),
  };
}
