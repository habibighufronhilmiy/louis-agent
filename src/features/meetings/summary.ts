import { summarizeWithModel } from '@/lib/ai/router';

const MAX_SUMMARY = 2_000;

/** Fallback deterministik saat model tidak tersedia: kalimat pembuka transkrip. */
export function fallbackSummary(transcript: string): string {
  const clean = transcript.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const sentences =
    clean
      .match(/[^.!?]+[.!?]+/g)
      ?.map((sentence) => sentence.trim())
      .filter((sentence) => sentence.length > 0) ?? [clean];
  let summary = '';
  for (const sentence of sentences.slice(0, 3)) {
    if (summary && summary.length + sentence.length > 380) break;
    summary = summary ? `${summary} ${sentence}` : sentence;
  }
  if (!summary) summary = clean.slice(0, 380);
  return `Ringkasan otomatis (tanpa model): ${summary}`.slice(0, MAX_SUMMARY);
}

export async function summarizeTranscript(transcript: string): Promise<string> {
  const trimmed = transcript.trim();
  if (!trimmed) return '';
  return (await summarizeWithModel(trimmed)) ?? fallbackSummary(trimmed);
}
