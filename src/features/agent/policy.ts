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

const CHASEABLE: TaskStatus[] = ['assigned', 'nudged', 'overdue'];

const WIB = 'Asia/Jakarta';
const hourFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: WIB,
  hour: '2-digit',
  hour12: false,
});
const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: WIB,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Jam kerja adalah jam Jakarta, bukan jam server. Vercel berjalan di UTC. */
export function wibHour(now: Date): number {
  return Number(hourFormatter.format(now));
}

/** Tanggal kalender WIB, `YYYY-MM-DD`. */
export function wibDate(now: Date): string {
  return dateFormatter.format(now);
}

export function daysBetweenDates(from: string, to: string): number {
  const [fy, fm, fd] = from.split('-').map(Number);
  const [ty, tm, td] = to.split('-').map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

export function withinWorkHours(now: Date, policy: Policy = POLICY): boolean {
  const hour = wibHour(now);
  return hour >= policy.workStartHour && hour < policy.workEndHour;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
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

  const lateDays = daysBetweenDates(task.dueDate, wibDate(ctx.now));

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
