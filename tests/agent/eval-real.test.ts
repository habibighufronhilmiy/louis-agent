import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { runExtraction } from '@/features/agent/extract';
import { isGrounded } from '@/lib/ai/grounding';
import { toDateOnly } from '@/lib/date';
import { defaultSeed } from '@/lib/seed';
import type { Meeting } from '@/lib/types';
import { isDueDateMatch } from './eval-due';

type Label = {
  title_contains: string;
  owner: string | null;
  due: string | null;
};

type Case = { file: string; expected_tasks: Label[] };

const hasKey = Boolean(process.env.GEMINI_API_KEY);
const root = process.cwd();

function readLabels(): Case[] {
  const raw = JSON.parse(readFileSync(path.join(root, 'data/eval/labels.json'), 'utf8'));
  return raw.cases as Case[];
}

function readTranscript(file: string): string {
  return readFileSync(path.join(root, 'data/eval/transcripts', file), 'utf8');
}

/**
 * Evaluasi ekstraksi dengan model sungguhan. Dilewati kalau GEMINI_API_KEY
 * tidak ada, supaya `npm test` dan CI tetap deterministik.
 */
const suite = hasKey ? describe : describe.skip;

suite('evaluasi ekstraksi (butuh GEMINI_API_KEY)', () => {
  it('mengukur presisi, recall, pemilik, tanggal, dan kutipan', async () => {
    const people = defaultSeed().people;
    const cases = readLabels();
    const today = new Date();
    const todayIso = toDateOnly(today);

    let expectedTotal = 0;
    let actualTotal = 0;
    let matched = 0;
    let ownerMatched = 0;
    let dueExpected = 0;
    let dueMatched = 0;
    let grounded = 0;
    const perCase: Array<Record<string, unknown>> = [];

    for (const item of cases) {
      const transcript = readTranscript(item.file);
      const meeting: Meeting = {
        id: `eval_${item.file}`,
        title: item.file,
        date: todayIso,
        transcript,
        status: 'drafted',
        trace: [],
        createdAt: today.toISOString(),
      };

      const result = await runExtraction({ meeting, people, openTasks: [], today });
      const used = new Set<number>();
      let caseDueExpected = 0;
      let caseDueMatched = 0;

      for (const expected of item.expected_tasks) {
        expectedTotal += 1;
        const needle = expected.title_contains.toLowerCase();
        const index = result.drafts.findIndex(
          (draft, i) =>
            !used.has(i) &&
            (draft.title.toLowerCase().includes(needle) ||
              draft.quote.toLowerCase().includes(needle))
        );
        if (index >= 0) {
          used.add(index);
          matched += 1;
          const draft = result.drafts[index];
          const ownerOk =
            expected.owner === null
              ? draft.ownerId === null
              : draft.ownerName.toLowerCase() === expected.owner.toLowerCase();
          if (ownerOk) ownerMatched += 1;

          if (expected.due !== null) {
            dueExpected += 1;
            caseDueExpected += 1;
            if (isDueDateMatch(expected.due, draft.dueDate, today)) {
              dueMatched += 1;
              caseDueMatched += 1;
            }
          }
        }
      }

      actualTotal += result.drafts.length;
      grounded += result.drafts.filter((draft) => isGrounded(draft.quote, transcript)).length;

      perCase.push({
        file: item.file,
        expected: item.expected_tasks.length,
        actual: result.drafts.length,
        matched: used.size,
        due_expected: caseDueExpected,
        due_matched: caseDueMatched,
        source: result.source,
        rejected: result.rejected,
      });
    }

    const precision = matched / Math.max(1, actualTotal);
    const recall = matched / Math.max(1, expectedTotal);
    const ownerAccuracy = ownerMatched / Math.max(1, matched);
    const dueAccuracy = dueExpected === 0 ? 1 : dueMatched / dueExpected;
    const groundedRate = grounded / Math.max(1, actualTotal);

    const summary = {
      tanggal: today.toISOString(),
      tanggal_acuan: todayIso,
      model: process.env.GEMINI_MODEL_PRIMARY ?? 'gemini-3.5-flash-lite (default)',
      kasus: cases.length,
      presisi: Number(precision.toFixed(3)),
      recall: Number(recall.toFixed(3)),
      akurasi_pemilik: Number(ownerAccuracy.toFixed(3)),
      akurasi_tanggal: Number(dueAccuracy.toFixed(3)),
      kutipan_sah: Number(groundedRate.toFixed(3)),
      tugas_diharapkan: expectedTotal,
      tugas_diusulkan: actualTotal,
      tenggat_diharapkan: dueExpected,
      tenggat_cocok: dueMatched,
      per_kasus: perCase,
    };

    console.log(JSON.stringify(summary, null, 2));

    const outDir = path.join(root, 'data/eval/results');
    mkdirSync(outDir, { recursive: true });
    writeFileSync(
      path.join(outDir, `hasil-${todayIso}.json`),
      `${JSON.stringify(summary, null, 2)}\n`,
      'utf8'
    );

    // Kutipan wajib sempurna: ini penjaga anti-halusinasi.
    expect(groundedRate).toBe(1);
    // Bukan target rubrik, hanya memastikan model benar-benar bekerja.
    expect(precision).toBeGreaterThan(0);
    expect(recall).toBeGreaterThan(0);
  }, 180_000);
});
