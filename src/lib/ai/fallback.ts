import { toDateOnly } from '@/lib/date';
import type { Person } from '@/lib/types';
import type { Proposal } from './schemas';

const CUES =
  /\b(tolong|mohon|harus|akan|siapkan|kirim|susun|rapikan|update|konfirmasi|selesaikan|buat|cek|tinjau|bandingkan|kumpulkan|tulis|pantau|hentikan|ganti|pindahkan|kerjakan)\b/i;

const MONTHS: Record<string, number> = {
  januari: 0, februari: 1, maret: 2, april: 3, mei: 4, juni: 5,
  juli: 6, agustus: 7, september: 8, oktober: 9, november: 10, desember: 11,
};

const WEEKDAYS: Record<string, number> = {
  minggu: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, sabtu: 6,
};

function iso(d: Date): string {
  return toDateOnly(d);
}

export function parseDueDate(text: string, today = new Date()): string | null {
  const lower = text.toLowerCase();

  const explicit = lower.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (explicit) return explicit[0];

  const dmy = lower.match(/(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)(?:\s+(\d{4}))?/);
  if (dmy) {
    const d = new Date(today.getFullYear(), MONTHS[dmy[2]], Number(dmy[1]));
    if (dmy[3]) d.setFullYear(Number(dmy[3]));
    return iso(d);
  }

  if (/\bbesok\b/.test(lower)) {
    const d = new Date(today);
    d.setDate(d.getDate() + 1);
    return iso(d);
  }
  if (/\blusa\b/.test(lower)) {
    const d = new Date(today);
    d.setDate(d.getDate() + 2);
    return iso(d);
  }
  if (/minggu depan|pekan depan/.test(lower)) {
    const d = new Date(today);
    d.setDate(d.getDate() + 7);
    return iso(d);
  }
  if (/akhir bulan/.test(lower)) {
    return iso(new Date(today.getFullYear(), today.getMonth() + 1, 0));
  }

  const weekday = lower.match(/\b(minggu|senin|selasa|rabu|kamis|jumat|sabtu)\b/);
  if (weekday) {
    const target = WEEKDAYS[weekday[1]];
    const d = new Date(today);
    let diff = (target - d.getDay() + 7) % 7;
    if (diff === 0) diff = 7;
    d.setDate(d.getDate() + diff);
    return iso(d);
  }

  return null;
}

function titleOf(sentence: string): string {
  const body = sentence
    .replace(/^[^:]{1,25}:\s*/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?]+$/, '');
  const clean = body.charAt(0).toUpperCase() + body.slice(1);
  return clean.length > 150 ? `${clean.slice(0, 147)}…` : clean;
}

function bodyOf(sentence: string): string {
  return sentence.replace(/^[^:]{1,25}:\s*/, '');
}

function speakerOf(sentence: string, people: Person[]): Person | null {
  const match = sentence.match(/^([^:]{1,25}):\s*/);
  if (!match) return null;
  const name = match[1].trim().toLowerCase();
  return people.find((p) => p.name.toLowerCase().startsWith(name)) ?? null;
}

function ownerOf(sentence: string, people: Person[]): Person | null {
  const lower = sentence.toLowerCase();
  let best: Person | null = null;
  let bestIndex = Number.POSITIVE_INFINITY;
  for (const person of people) {
    const first = person.name.split(' ')[0].toLowerCase();
    const idx = lower.search(new RegExp(`\\b${first}\\b`));
    if (idx >= 0 && idx < bestIndex) {
      best = person;
      bestIndex = idx;
    }
  }
  return best;
}

export function splitSentences(transcript: string): string[] {
  return transcript
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/**
 * Fallback deterministik saat model tidak tersedia. Sengaja memberi
 * keyakinan rendah supaya semua hasil tetap lewat gerbang manusia.
 */
export function extractFallback(
  transcript: string,
  people: Person[],
  today = new Date()
): Proposal[] {
  const out: Proposal[] = [];
  for (const sentence of splitSentences(transcript)) {
    if (sentence.length < 20 || sentence.includes('?')) continue;
    if (!CUES.test(sentence)) continue;

    const body = bodyOf(sentence);
    // Nama yang disebut di badan kalimat adalah yang diminta; kalau tidak ada,
    // pemiliknya adalah pembicara.
    const owner = ownerOf(body, people) ?? speakerOf(sentence, people);
    const due = parseDueDate(sentence, today);
    const lower = sentence.toLowerCase();
    const priority = /paling lambat|segera|hari ini|besok|jangan sampai|urgent/.test(lower)
      ? 3
      : /kalau sempat|opsional|nanti saja/.test(lower)
        ? 1
        : 2;

    const confidence = Math.min(
      0.7,
      0.45 + (owner ? 0.15 : 0) + (due ? 0.1 : 0)
    );

    out.push({
      title: titleOf(sentence),
      owner_name: owner?.name ?? null,
      due_date: due,
      priority,
      quote: sentence,
      confidence: Number(confidence.toFixed(2)),
    });
  }
  return out;
}
