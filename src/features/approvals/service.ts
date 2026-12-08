import { mutate } from '@/lib/db';
import { sendMail } from '@/lib/email';
import { env } from '@/lib/env';
import { newId, nowIso } from '@/lib/ids';
import { currentUser } from '@/lib/session';

export type DecisionOutcome = 'sent' | 'queued' | 'failed' | 'rejected' | 'stale';

export type DecisionResult = { outcome: DecisionOutcome; reason: string };

/**
 * Gerbang 2: pengingat dan eskalasi baru dikirim setelah manusia menyetujui.
 * Isi pesan boleh diedit sebelum dikirim.
 */
export async function decideApproval(
  approvalId: string,
  decision: 'approve' | 'reject',
  edits?: { subject?: string; body?: string }
): Promise<DecisionResult> {
  const db = await mutate(async (draft) => {
    const approval = draft.approvals.find((a) => a.id === approvalId);
    if (!approval || approval.status !== 'pending') return null;

    approval.status = decision === 'approve' ? 'approved' : 'rejected';
    approval.decidedAt = nowIso();
    if (edits?.subject) approval.subject = edits.subject.slice(0, 200);
    if (edits?.body) approval.body = edits.body.slice(0, 4000);

    const task = draft.tasks.find((t) => t.id === approval.taskId);
    if (!task) return { approval, task: null };

    if (decision === 'approve') {
      if (approval.kind === 'nudge') {
        task.status = task.status === 'blocked' ? 'blocked' : 'nudged';
        task.reminderCount += 1;
        task.lastNudgeAt = nowIso();
      } else {
        task.status = 'escalated';
        task.escalatedAt = nowIso();
      }
      task.updatedAt = nowIso();
    }

    draft.events.push({
      id: newId('e'),
      taskId: task.id,
      type: decision === 'approve' ? (approval.kind === 'nudge' ? 'nudged' : 'escalated') : 'dropped',
      actor: currentUser.name,
      note:
        decision === 'approve'
          ? `${approval.kind === 'nudge' ? 'Pengingat' : 'Eskalasi'} disetujui untuk ${approval.to}`
          : `${approval.kind === 'nudge' ? 'Pengingat' : 'Eskalasi'} ditolak`,
      at: nowIso(),
    });

    return { approval, task };
  });

  if (!db) return { outcome: 'stale', reason: 'Persetujuan sudah diproses' };
  if (decision === 'reject') return { outcome: 'rejected', reason: 'Ditolak, tidak ada yang dikirim' };

  const mail = await sendMail({
    to: db.approval.to,
    subject: db.approval.subject,
    body: db.approval.body,
  });
  if (mail.delivered) return { outcome: 'sent', reason: mail.reason };
  return {
    outcome: env.resendKey ? 'failed' : 'queued',
    reason: mail.reason,
  };
}
