import { addDays, today } from '@/lib/date';
import { mutate } from '@/lib/db';
import { newId, nowIso } from '@/lib/ids';
import { currentUser } from '@/lib/session';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';
import { verifyTaskToken } from '@/lib/token';
import { OPEN_STATUSES } from '@/lib/types';

export type TaskAction = 'done' | 'blocked' | 'extension';

export type SubmitResult = { ok: true } | { ok: false; error: string };

/**
 * Hanya pemilik tugas yang bisa mengubah status, dan tautannya harus bertanda
 * `member`. Tautan `view` milik atasan sengaja ditolak di sini.
 */
export async function submitTaskStatus(
  token: string,
  action: TaskAction,
  evidence: string,
  days = 3,
  workspaceId: string = DEFAULT_WORKSPACE_ID
): Promise<SubmitResult> {
  const verified = verifyTaskToken(token);
  if (!verified || verified.role !== 'member') {
    return { ok: false, error: 'Tautan ini tidak bisa dipakai untuk mengubah tugas' };
  }
  const taskId = verified.taskId;

  const note = evidence.trim();
  if (action === 'done' && note.length < 3) {
    return { ok: false, error: 'Bukti wajib diisi sebelum menandai selesai' };
  }
  if (action === 'extension' && (!Number.isInteger(days) || days < 1 || days > 7)) {
    return { ok: false, error: 'Perpanjangan harus antara 1 sampai 7 hari' };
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
      const already = db.approvals.some(
        (a) => a.taskId === taskId && a.kind === 'extension' && a.status === 'pending'
      );
      if (already) {
        return {
          ok: false as const,
          error: 'Permintaan perpanjangan sudah menunggu persetujuan',
        };
      }

      const proposed = addDays(task.dueDate ?? today(), days);
      db.approvals.push({
        id: newId('a'),
        kind: 'extension',
        taskId,
        proposedDueDate: proposed,
        to: currentUser.email,
        subject: `Perpanjangan: ${task.title}`,
        body: [
          `Halo ${currentUser.name.split(' ')[0]},`,
          '',
          `${task.ownerName} meminta perpanjangan untuk "${task.title}".`,
          `Tenggat sekarang: ${task.dueDate ?? 'belum ditetapkan'}.`,
          `Diusulkan menjadi: ${proposed}.`,
          '',
          'Setujui atau tolak di halaman persetujuan.',
        ].join('\n'),
        status: 'pending',
        createdAt: nowIso(),
        decidedAt: null,
      });

      db.events.push({
        id: newId('e'),
        taskId,
        type: 'extension_requested',
        actor: task.ownerName,
        note: `Meminta perpanjangan sampai ${proposed} (menunggu persetujuan)`,
        at: nowIso(),
      });
    }

    task.updatedAt = nowIso();
    return { ok: true as const };
  }, workspaceId);
}
