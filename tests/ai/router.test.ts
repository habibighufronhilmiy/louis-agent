import { describe, expect, it } from 'vitest';
import { extractionPrompt, summaryPrompt } from '@/lib/ai/router';
import { defaultSeed } from '@/lib/seed';

describe('extractionPrompt', () => {
  const people = defaultSeed().people;

  it('keeps tasks whose owner is not in the directory as null', () => {
    const text = extractionPrompt('Rani, tolong cek stok.', people, '2026-12-17');
    expect(text).toContain('owner_name null');
    expect(text).toContain('JANGAN buang');
  });

  it('sends today with weekday and maps relative dates', () => {
    const text = extractionPrompt('besok saya kirim', people, '2026-12-17');
    expect(text).toContain('2026-12-17 (Kamis)');
    expect(text).toContain('besok = +1 hari');
    expect(text).toContain('lusa = +2 hari');
    expect(text).toContain('minggu depan = +7 hari');
  });

  it('excludes questions and vague promises and truncates long transcripts', () => {
    const text = extractionPrompt('x'.repeat(20_000), people, '2026-12-17');
    expect(text).toContain('bukan komitmen');
    expect(text.length).toBeLessThan(13_500);
  });
});

describe('summaryPrompt', () => {
  it('asks for a grounded Indonesian bullet summary and truncates long transcripts', () => {
    const text = summaryPrompt('x'.repeat(20_000));
    expect(text).toContain('Jangan menambah fakta');
    expect(text).toContain('"- "');
    expect(text.length).toBeLessThan(13_500);
  });
});
