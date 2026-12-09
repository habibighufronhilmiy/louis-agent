import type { Task, TaskStatus } from '@/lib/types';

export type Policy = {
  workStartHour: number;
  workEndHour: number;
  maxNudgesPerWeek: number;
  escalateAfterDays: number;
};

export const POLICY: Policy = {
  workStartHour: 9,
  workEndHour: 17,
  maxNudgesPerWeek: 2,
  escalateAfterDays: 2,
};

export type Decision = { kind: 'nudge' | 'escalate'; reason: string };

const CHASEABLE: TaskStatus[] = ['assigned', 'nudged'];

const JAKARTA = 'Asia/Jakarta';

function hourInJakarta(now: Date): number {
  return Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: JAKARTA,
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(now)
  );
}

export function withinWorkHours(now: Date, policy: Policy = POLICY): boolean {
  const hour = hourInJakarta(now);
  return hour >= policy.workStartHour && hour < policy.workEndHour;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function lateDaysFor(dueDate: string, now: Date): number {
  const dueDay = new Date(`${dueDate}T00:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today.getTime() - dueDay.getTime()) / 86_400_000);
}

/**
 * Satu-satunya tempat yang memutuskan kapan Louis boleh menagih.
 * Tidak pernah mengirim; hanya mengusulkan ke gerbang manusia.
 */
export function decide(
  task: Pick<Task, 'status' | 'dueDate' | 'reminderCount' | 'createdAt'>,
  ctx: { now: Date; nudgesLastWeek: number; policy?: Policy }
): Decision | null {
  const policy = ctx.policy ?? POLICY;

  // Pemilik melaporkan terhambat: jangan ditagih lagi, naikkan ke manusia.
  if (task.status === 'blocked') {
    return { kind: 'escalate', reason: 'Pemilik melaporkan tugas terhambat' };
  }

  if (!CHASEABLE.includes(task.status)) return null;
  if (ctx.nudgesLastWeek >= policy.maxNudgesPerWeek) return null;

  if (!task.dueDate) {
    const age = addDays(new Date(task.createdAt), 3);
    if (ctx.now >= age && task.reminderCount === 0) {
      return { kind: 'nudge', reason: 'Tanpa tenggat dan sudah berjalan lebih dari 3 hari' };
    }
    return null;
  }

  const lateDays = lateDaysFor(task.dueDate, ctx.now);

  if (lateDays >= policy.escalateAfterDays && task.reminderCount >= 1) {
    return {
      kind: 'escalate',
      reason: `Lewat tenggat ${lateDays} hari dan sudah diingatkan ${task.reminderCount} kali`,
    };
  }

  if (lateDays >= 0 && task.reminderCount === 0) {
    return { kind: 'nudge', reason: 'Tenggat sudah lewat, belum pernah diingatkan' };
  }

  if (lateDays === -1 && task.reminderCount === 0) {
    return { kind: 'nudge', reason: 'Tenggat besok, pengingat pertama' };
  }

  return null;
}
