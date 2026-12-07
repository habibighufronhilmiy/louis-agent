import { signTaskToken } from '@/lib/token';
import type { Task } from '@/lib/types';

export function taskLink(taskId: string): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return `${base}/t/${signTaskToken(taskId)}`;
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
      taskLink(task.id),
      '',
      '— Louis, agen tindak lanjut rapat',
    ].join('\n'),
  };
}

export function escalationEmail(task: Task, lateDays: number): { subject: string; body: string } {
  return {
    subject: `Eskalasi: ${task.title}`,
    body: [
      'Halo,',
      '',
      `Tugas "${task.title}" untuk ${task.ownerName} sudah lewat tenggat ${lateDays} hari dan sudah diingatkan.`,
      '',
      'Louis mengusulkan eskalasi. Status tugas dan riwayat pengingat ada di:',
      taskLink(task.id),
      '',
      '— Louis, agen tindak lanjut rapat',
    ].join('\n'),
  };
}
