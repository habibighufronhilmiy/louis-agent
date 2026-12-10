import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isDueDateMatch, resolveExpectedDueDates } from './eval-due';

type EvalCase = {
  file: string;
  expected_tasks: Array<{ title_contains: string; owner: string | null; due: string | null }>;
};

describe('eval due date accuracy helper', () => {
  // Wednesday, 9 Dec 2026 (local time)
  const ref = new Date(2026, 11, 9, 0, 30, 0);

  it('resolves explicit ISO and Indonesian day-month dates without UTC shift', () => {
    expect(resolveExpectedDueDates('2026-12-01', ref)).toEqual(['2026-12-01']);
    expect(resolveExpectedDueDates('19 Desember', ref)).toEqual(['2026-12-19']);
    expect(resolveExpectedDueDates('1 Desember 2025', ref)).toEqual(['2025-12-01']);
  });

  it('resolves relative Indonesian and English phrases from the reference date', () => {
    expect(resolveExpectedDueDates('besok', ref)).toEqual(['2026-12-10']);
    expect(resolveExpectedDueDates('lusa', ref)).toEqual(['2026-12-11']);
    expect(resolveExpectedDueDates('akhir bulan', ref)).toEqual(['2026-12-31']);
    expect(resolveExpectedDueDates('minggu depan', ref)).toEqual([
      '2026-12-16',
      '2026-12-14',
    ]);
  });

  it('resolves Indonesian and English weekdays including next-weekday phrases', () => {
    expect(resolveExpectedDueDates('Jumat', ref)).toEqual(['2026-12-11']);
    expect(resolveExpectedDueDates('Friday', ref)).toEqual(['2026-12-11']);
    expect(resolveExpectedDueDates('Senin', ref)).toEqual(['2026-12-14']);
    expect(resolveExpectedDueDates('next Monday', ref)).toEqual(['2026-12-14']);
    // Same weekday as reference date (Wednesday) advances one full week
    expect(resolveExpectedDueDates('Rabu', ref)).toEqual(['2026-12-16']);
    // Explicit "next Friday" on Wednesday accepts both upcoming Friday and following week's Friday
    expect(resolveExpectedDueDates('next Friday', ref)).toEqual([
      '2026-12-11',
      '2026-12-18',
    ]);
  });

  it('matches actual due dates accurately and rejects mismatches or missing dates', () => {
    expect(isDueDateMatch('Jumat', '2026-12-11', ref)).toBe(true);
    expect(isDueDateMatch('Jumat', '2026-12-12', ref)).toBe(false);
    expect(isDueDateMatch('Jumat', null, ref)).toBe(false);
    expect(isDueDateMatch(null, null, ref)).toBe(true);
    expect(isDueDateMatch(null, '2026-12-11', ref)).toBe(false);
  });

  it('supports every non-null due label present in data/eval/labels.json', () => {
    const labelsPath = path.join(process.cwd(), 'data/eval/labels.json');
    const raw = JSON.parse(readFileSync(labelsPath, 'utf8')) as { cases: EvalCase[] };

    for (const item of raw.cases) {
      for (const task of item.expected_tasks) {
        if (task.due === null) continue;
        const resolved = resolveExpectedDueDates(task.due, ref);
        expect(resolved.length, `${item.file} due="${task.due}"`).toBeGreaterThan(0);
        for (const iso of resolved) {
          expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        }
      }
    }
  });
});
