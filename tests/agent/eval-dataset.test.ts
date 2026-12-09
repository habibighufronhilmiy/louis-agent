import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractFallback } from '@/lib/ai/fallback';
import { isGrounded } from '@/lib/ai/grounding';
import { defaultSeed } from '@/lib/seed';

type ExpectedTask = {
  title_contains: string;
  owner: string | null;
  due: string | null;
};

type EvalCase = {
  file: string;
  expected_tasks: ExpectedTask[];
};

const root = process.cwd();
const transcriptsDir = path.join(root, 'data/eval/transcripts');
const labelsPath = path.join(root, 'data/eval/labels.json');

function loadLabels(): EvalCase[] {
  const raw = JSON.parse(readFileSync(labelsPath, 'utf8')) as { cases: EvalCase[] };
  return raw.cases;
}

describe('eval dataset integrity', () => {
  const cases = loadLabels();
  const filesOnDisk = readdirSync(transcriptsDir)
    .filter((file) => file.endsWith('.txt'))
    .sort();

  it('keeps labels.json and data/eval/transcripts in one-to-one sync', () => {
    const labeledFiles = cases.map((item) => item.file);
    expect(new Set(labeledFiles).size).toBe(labeledFiles.length);
    expect([...labeledFiles].sort()).toEqual(filesOnDisk);
    expect(cases.length).toBeGreaterThanOrEqual(15);
  });

  it('uses valid synthetic owners and non-empty transcripts without real emails', () => {
    const validOwners = new Set(defaultSeed().people.map((person) => person.name));
    const emailPattern = /\b[\w.+-]+@(?!studio\.test\b)[\w.-]+\.[a-z]{2,}\b/i;

    for (const item of cases) {
      const content = readFileSync(path.join(transcriptsDir, item.file), 'utf8').trim();
      expect(content.length, `${item.file} should not be empty`).toBeGreaterThan(20);
      expect(emailPattern.test(content), `${item.file} must not contain real emails`).toBe(false);

      for (const expected of item.expected_tasks) {
        expect(expected.title_contains.trim().length).toBeGreaterThan(0);
        if (expected.owner !== null) {
          expect(validOwners.has(expected.owner), `${item.file} unknown owner ${expected.owner}`).toBe(true);
        }
      }
    }
  });

  it('produces only grounded quotes when run through fallback extraction', () => {
    const people = defaultSeed().people;
    const today = new Date('2026-12-09T10:00:00');

    for (const item of cases) {
      const transcript = readFileSync(path.join(transcriptsDir, item.file), 'utf8');
      const proposals = extractFallback(transcript, people, today);
      for (const proposal of proposals) {
        expect(
          isGrounded(proposal.quote, transcript),
          `${item.file} produced ungrounded quote: ${proposal.quote}`
        ).toBe(true);
      }
    }
  });
});
