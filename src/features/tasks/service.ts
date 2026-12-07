import { addDays } from '@/lib/date';
import { mutate } from '@/lib/db';
import { newId, nowIso } from '@/lib/ids';
import { verifyTaskToken } from '@/lib/token';
import { OPEN_STATUSES } from '@/lib/types';

export type TaskAction = 'done' | 'blocked' | 'extension';

export type SubmitResult = { ok: true } | { ok: false; error: string };

/**
 * Hanya pemilik tugas yang bisa menutup, dan hanya dengan bukti.
 * Louis tidak pernah menutup tugas atas namanya sendiri.
 */
export async function submitTaskStatus(
  token: string,
  action: TaskAction,
  evidence: string
): Promise<SubmitResult> {
  const taskId = verifyTaskToken(token);
  if (!taskId) return { ok: false, error: 'Tautan tidak valid' };

  const note = evidence.trim();
  if (action === 'done' && note.length < 3) {
    return { ok: false, error: 'Bukti wajib diisi sebelum menandai selesai' };
  }

  return mutate((db) => {
    const task = db.tasks.find((t) => t.id === taskId);
    if (!task) return { ok: false as const, error: 'Tugas tidak ditemukan' };
    if (!OPEN_STATUSES.includes(task.status)) {
      return { ok: false as const, error: 'Tugas ini sudah ditutup' };
    }

    if (action === 'done') {
      task.status = 'done';
      task.evidence = note;
      db.events.push({
        id: newId('e'),
        taskId,
        type: 'closed',
        actor: task.ownerName,
        note: `Ditutup pemilik. Bukti: ${note.slice(0, 200)}`,
        at: nowIso(),
      });
    }

    if (action === 'blocked') {
      task.status = 'blocked';
      task.evidence = note || null;
      db.events.push({
        id: newId('e'),
        taskId,
        type: 'blocked',
        actor: task.ownerName,
        note: note ? `Terhambat: ${note.slice(0, 200)}` : 'Terhambat tanpa catatan',
        at: nowIso(),
      });
    }

    if (action === 'extension') {
      const base = task.dueDate ?? new Date().toISOString().slice(0, 10);
      task.dueDate = addDays(base, 3);
      db.events.push({
        id: newId('e'),
        taskId,
        type: 'extension_requested',
        actor: task.ownerName,
        note: `Minta perpanjangan sampai ${task.dueDate}`,
        at: nowIso(),
      });
    }

    task.updatedAt = nowIso();
    return { ok: true as const };
  });
}
