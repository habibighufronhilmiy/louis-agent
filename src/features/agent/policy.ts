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

const JAKARTA_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: JAKARTA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function dateOnlyInJakarta(date: Date): string {
  const parts = JAKARTA_DATE.formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

function dateOnlyToUtc(dateOnly: string): number {
  const [year, month, day] = dateOnly.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function lateDaysFor(dueDate: string, now: Date): number {
  return Math.round(
    (dateOnlyToUtc(dateOnlyInJakarta(now)) - dateOnlyToUtc(dueDate)) / 86_400_000
  );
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
