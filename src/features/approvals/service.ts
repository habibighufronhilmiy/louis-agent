import { getDb, mutate } from '@/lib/db';
import { sendMail } from '@/lib/email';
import { env } from '@/lib/env';
import { newId, nowIso } from '@/lib/ids';
import { currentUser } from '@/lib/session';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';
import { OPEN_STATUSES } from '@/lib/types';

export type DecisionOutcome =
  | 'sent'
  | 'queued'
  | 'failed'
  | 'rejected'
  | 'stale'
  | 'updated'
  | 'invalid';

export type DecisionResult = { outcome: DecisionOutcome; reason: string };

/**
 * Gerbang 2: pengingat dan eskalasi baru dikirim setelah manusia menyetujui.
 *
 * Urutannya sengaja: kirim dulu, baru ubah status. Kalau email gagal, tugas
 * tidak boleh tercatat "diingatkan" dan usulan tetap menunggu supaya bisa
 * dicoba lagi.
 */
export async function decideApproval(
  approvalId: string,
  decision: 'approve' | 'reject',
  edits?: { subject?: string; body?: string; actor?: string },
  workspaceId: string = DEFAULT_WORKSPACE_ID
): Promise<DecisionResult> {
  const actor = edits?.actor?.trim() || currentUser.name;
  const snapshot = await getDb(workspaceId);
  const found = snapshot.approvals.find((a) => a.id === approvalId);
  if (!found || found.status !== 'pending') {
    return { outcome: 'stale', reason: 'Persetujuan sudah diproses' };
  }

  // Kosong bukan berarti "pakai teks lama": reviewer yang mengosongkan harus
  // tahu isinya tidak akan terkirim.
  if (edits?.subject !== undefined && !edits.subject.trim()) {
    return { outcome: 'invalid', reason: 'Subjek tidak boleh kosong' };
  }
  if (edits?.body !== undefined && !edits.body.trim()) {
    return { outcome: 'invalid', reason: 'Isi pesan tidak boleh kosong' };
  }

  const subject = edits?.subject?.trim() ? edits.subject.slice(0, 200) : found.subject;
  const body = edits?.body?.trim() ? edits.body.slice(0, 4000) : found.body;

  if (decision === 'reject') {
    await mutate((draft) => {
      const approval = draft.approvals.find((a) => a.id === approvalId);
      if (!approval || approval.status !== 'pending') return;
      approval.status = 'rejected';
      approval.decidedAt = nowIso();
      approval.subject = subject;
      approval.body = body;
      draft.events.push({
        id: newId('e'),
        taskId: approval.taskId,
        type: 'dropped',
        actor,
        note: `${label(approval.kind)} ditolak`,
        at: nowIso(),
      });
    }, workspaceId);
    return { outcome: 'rejected', reason: 'Ditolak, tidak ada yang dikirim' };
  }

  const isExtension = found.kind === 'extension';
  let mail: { delivered: boolean; reason: string } | null = null;

  if (!isExtension) {
    const sent = await sendMail({ to: found.to, subject, body });
    mail = sent;
    if (!sent.delivered && env.brevoKey) {
      await mutate((draft) => {
        draft.events.push({
          id: newId('e'),
          taskId: found.taskId,
          type: 'send_failed',
          actor: 'louis',
          note: `Gagal kirim: ${sent.reason}. Usulan tetap menunggu dan tugas tidak berubah.`,
          at: nowIso(),
        });
      }, workspaceId);
      return { outcome: 'failed', reason: sent.reason };
    }
  }

  await mutate((draft) => {
    const approval = draft.approvals.find((a) => a.id === approvalId && a.status === 'pending');
    if (!approval) return;
    approval.status = 'approved';
    approval.decidedAt = nowIso();
    approval.subject = subject;
    approval.body = body;

    const task = draft.tasks.find((t) => t.id === approval.taskId);
    if (!task) return;

    if (approval.kind === 'extension') {
      if (approval.proposedDueDate) task.dueDate = approval.proposedDueDate;
      if (OPEN_STATUSES.includes(task.status)) task.status = 'assigned';
      draft.events.push({
        id: newId('e'),
        taskId: task.id,
        type: 'extension_approved',
        actor,
        note: `Perpanjangan disetujui sampai ${task.dueDate ?? 'tanpa tenggat'}`,
        at: nowIso(),
      });
    } else if (approval.kind === 'nudge') {
      task.status = task.status === 'blocked' ? 'blocked' : 'nudged';
      task.reminderCount += 1;
      task.lastNudgeAt = nowIso();
      draft.events.push({
        id: newId('e'),
        taskId: task.id,
        type: 'nudged',
        actor,
        note: `Pengingat disetujui untuk ${approval.to}`,
        at: nowIso(),
      });
    } else {
      task.status = 'escalated';
      task.escalatedAt = nowIso();
      draft.events.push({
        id: newId('e'),
        taskId: task.id,
        type: 'escalated',
        actor,
        note: `Eskalasi disetujui untuk ${approval.to}`,
        at: nowIso(),
      });
    }

    task.updatedAt = nowIso();
  }, workspaceId);

  if (isExtension) return { outcome: 'updated', reason: 'Tenggat diperbarui' };
  return mail?.delivered
    ? { outcome: 'sent', reason: mail.reason }
    : { outcome: 'queued', reason: mail?.reason ?? 'Email belum dikonfigurasi' };
}

function label(kind: 'nudge' | 'escalate' | 'extension'): string {
  if (kind === 'extension') return 'Perpanjangan';
  return kind === 'nudge' ? 'Pengingat' : 'Eskalasi';
}
