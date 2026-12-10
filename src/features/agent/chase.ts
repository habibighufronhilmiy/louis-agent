import { newId, nowIso } from '@/lib/ids';
import type { Approval, Db, Task } from '@/lib/types';
import { escalationEmail, nudgeEmail } from './messages';
import { decide, lateDaysFor, withinWorkHours, POLICY, type Policy } from './policy';

export type ChaseSummary = {
  proposed: number;
  skipped: string;
  details: string[];
};

function lateDays(task: Task, now: Date): number {
  if (!task.dueDate) return 0;
  return Math.max(0, lateDaysFor(task.dueDate, now));
}

function alreadyPending(db: Db, taskId: string, kind: Approval['kind']): boolean {
  return db.approvals.some(
    (a) => a.taskId === taskId && a.kind === kind && a.status === 'pending'
  );
}

/**
 * Dijalankan cron. Tidak pernah mengirim email sendiri:
 * semua hasil masuk ke inbox persetujuan (gate 2).
 */
export function runChase(
  db: Db,
  options: { now?: Date; policy?: Policy } = {}
): ChaseSummary {
  const now = options.now ?? new Date();
  const policy = options.policy ?? POLICY;

  if (!withinWorkHours(now, policy)) {
    return { proposed: 0, skipped: 'di luar jam kerja', details: [] };
  }

  const details: string[] = [];
  let proposed = 0;

  for (const task of db.tasks) {
    const nudgesLastWeek = db.events.filter(
      (e) =>
        e.taskId === task.id &&
        e.type === 'nudged' &&
        now.getTime() - new Date(e.at).getTime() <= 7 * 86_400_000
    ).length;

    const decision = decide(task, { now, nudgesLastWeek, policy });
    if (!decision) continue;
    if (alreadyPending(db, task.id, decision.kind)) continue;

    const person = db.people.find((p) => p.id === task.ownerId);
    let to = person?.email ?? '';
    let subject = '';
    let body = '';

    if (decision.kind === 'escalate') {
      const manager = db.people.find((p) => p.id === person?.managerId);
      to = manager?.email ?? person?.email ?? '';
      const mail = escalationEmail(task, lateDays(task, now));
      subject = mail.subject;
      body = mail.body;
    } else {
      const mail = nudgeEmail(task);
      subject = mail.subject;
      body = mail.body;
    }

    if (!to) {
      details.push(`${task.title.slice(0, 40)}: pemilik tanpa email`);
      continue;
    }

    db.approvals.push({
      id: newId('a'),
      kind: decision.kind,
      taskId: task.id,
      proposedDueDate: null,
      to,
      subject,
      body,
      status: 'pending',
      createdAt: nowIso(),
      decidedAt: null,
    });

    db.events.push({
      id: newId('e'),
      taskId: task.id,
      type: decision.kind === 'escalate' ? 'escalation_proposed' : 'nudge_proposed',
      actor: 'louis',
      note: `${decision.reason} (menunggu persetujuan)`,
      at: nowIso(),
    });

    proposed += 1;
    details.push(`${task.title.slice(0, 40)}: usul ${decision.kind}`);
  }

  return {
    proposed,
    skipped: proposed === 0 ? 'tidak ada tugas yang perlu ditagih' : '',
    details,
  };
}
