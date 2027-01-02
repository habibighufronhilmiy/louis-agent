import { mutate } from '@/lib/db';
import { newId, nowIso } from '@/lib/ids';
import { currentUser } from '@/lib/session';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';

export type TaskEditInput = {
  title: string;
  ownerId: string;
  dueDate: string;
  cancel: boolean;
};

export type EditResult = { ok: true } | { ok: false; error: string };

/**
 * Edit manual oleh PM: ganti pemilik, ubah tenggat, atau batalkan.
 * Tugas yang sudah dieskalasi ikut bisa dijadwalkan ulang di sini, karena
 * penjadwal tidak akan menyentuhnya lagi.
 */
export async function editTask(
  taskId: string,
  input: TaskEditInput,
  actor = currentUser.name,
  workspaceId: string = DEFAULT_WORKSPACE_ID
): Promise<EditResult> {
  return mutate((db) => {
    const task = db.tasks.find((t) => t.id === taskId);
    if (!task) return { ok: false as const, error: 'Tugas tidak ditemukan' };
    if (task.status === 'done' || task.status === 'dropped') {
      return { ok: false as const, error: 'Tugas ini sudah ditutup dan tidak bisa diubah' };
    }

    const notes: string[] = [];

    if (input.cancel) {
      task.status = 'dropped';
      task.updatedAt = nowIso();
      db.events.push({
        id: newId('e'),
        taskId,
        type: 'dropped',
        actor,
        note: 'Dibatalkan oleh pengelola',
        at: nowIso(),
      });
      return { ok: true as const };
    }

    const title = input.title.trim();
    if (title && title !== task.title) {
      notes.push(`judul "${task.title.slice(0, 40)}" menjadi "${title.slice(0, 40)}"`);
      task.title = title.slice(0, 160);
    }

    const owner = input.ownerId ? db.people.find((p) => p.id === input.ownerId) : undefined;
    if (input.ownerId && !owner) return { ok: false as const, error: 'Pemilik tidak dikenal' };

    const nextOwnerId = owner?.id ?? null;
    const nextOwnerName = owner?.name ?? 'Belum ditentukan';
    if (nextOwnerId !== task.ownerId) {
      notes.push(`pemilik menjadi ${nextOwnerName}`);
      task.ownerId = nextOwnerId;
      task.ownerName = nextOwnerName;
    }

    const nextDue = input.dueDate || null;
    if (nextDue !== task.dueDate) {
      notes.push(`tenggat menjadi ${nextDue ?? 'tanpa tenggat'}`);
      task.dueDate = nextDue;
    }

    if (task.status === 'unassigned' && task.ownerId) {
      task.status = 'assigned';
      notes.push('status berjalan karena sudah ada pemilik');
    }

    if (task.status === 'escalated' && (nextDue !== task.dueDate || nextOwnerId !== task.ownerId)) {
      task.status = 'assigned';
      task.escalatedAt = null;
      notes.push('dijadwalkan ulang setelah eskalasi');
    }

    task.updatedAt = nowIso();
    db.events.push({
      id: newId('e'),
      taskId,
      type: 'edited',
      actor,
      note: notes.length > 0 ? `Diedit: ${notes.join(', ')}` : 'Disimpan tanpa perubahan',
      at: nowIso(),
    });

    return { ok: true as const };
  }, workspaceId);
}
