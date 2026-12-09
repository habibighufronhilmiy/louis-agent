import { addDays, toDateOnly } from '@/lib/date';

const MONTHS: Record<string, number> = {
  januari: 0,
  februari: 1,
  maret: 2,
  april: 3,
  mei: 4,
  juni: 5,
  juli: 6,
  agustus: 7,
  september: 8,
  oktober: 9,
  november: 10,
  desember: 11,
};

const WEEKDAYS: Record<string, number> = {
  minggu: 0,
  sunday: 0,
  senin: 1,
  monday: 1,
  selasa: 2,
  tuesday: 2,
  rabu: 3,
  wednesday: 3,
  kamis: 4,
  thursday: 4,
  jumat: 5,
  friday: 5,
  sabtu: 6,
  saturday: 6,
};

function mondayOfNextWeek(referenceDate: Date): string {
  const day = referenceDate.getDay();
  // Monday = 1 ... Saturday = 6, Sunday = 0 -> next Monday is 1..7 days ahead.
  const daysUntilNextMonday = day === 0 ? 1 : 8 - day;
  return addDays(toDateOnly(referenceDate), daysUntilNextMonday);
}

/**
 * Resolves a manual label due-date phrase from data/eval/labels.json into one
 * or more acceptable YYYY-MM-DD local dates for a given reference date.
 */
export function resolveExpectedDueDates(
  labelDue: string,
  referenceDate: Date
): string[] {
  const normalized = labelDue.trim().toLowerCase();
  const refIso = toDateOnly(referenceDate);

  const explicitIso = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (explicitIso) return [explicitIso[0]];

  const dmy = normalized.match(
    /^(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)(?:\s+(\d{4}))?$/
  );
  if (dmy) {
    const year = dmy[3] ? Number(dmy[3]) : referenceDate.getFullYear();
    return [toDateOnly(new Date(year, MONTHS[dmy[2]], Number(dmy[1])))];
  }

  if (normalized === 'besok' || normalized === 'tomorrow') {
    return [addDays(refIso, 1)];
  }
  if (normalized === 'lusa') {
    return [addDays(refIso, 2)];
  }
  if (normalized === 'akhir bulan' || normalized === 'end of month') {
    const endOfMonth = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth() + 1,
      0
    );
    return [toDateOnly(endOfMonth)];
  }
  if (
    normalized === 'minggu depan' ||
    normalized === 'pekan depan' ||
    normalized === 'next week'
  ) {
    return Array.from(new Set([addDays(refIso, 7), mondayOfNextWeek(referenceDate)]));
  }

  const nextWeekdayMatch = normalized.match(
    /^(?:next\s+)?(minggu|senin|selasa|rabu|kamis|jumat|sabtu|sunday|monday|tuesday|wednesday|thursday|friday|saturday)(?:\s+depan)?$/
  );
  if (nextWeekdayMatch) {
    const target = WEEKDAYS[nextWeekdayMatch[1]];
    const current = referenceDate.getDay();
    let diff = (target - current + 7) % 7;
    if (diff === 0) diff = 7;
    const upcoming = addDays(refIso, diff);
    const hasExplicitNext =
      normalized.startsWith('next ') || normalized.endsWith(' depan');
    if (hasExplicitNext && current !== 0 && target > current) {
      return [upcoming, addDays(upcoming, 7)];
    }
    return [upcoming];
  }

  throw new Error(`Unsupported eval due-date label: "${labelDue}"`);
}

export function isDueDateMatch(
  labelDue: string | null,
  actualDue: string | null,
  referenceDate: Date
): boolean {
  if (labelDue === null) return actualDue === null;
  if (actualDue === null) return false;
  return resolveExpectedDueDates(labelDue, referenceDate).includes(actualDue);
}
