import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText, type LanguageModel } from 'ai';
import { env } from '@/lib/env';
import type { Person } from '@/lib/types';
import type { Proposal } from './schemas';

export type ModelResult = {
  proposals: Proposal[];
  source: 'gemini' | 'fallback';
  model: string;
  error?: string;
};

const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function weekdayName(today: string): string {
  const [year, month, day] = today.split('-').map(Number);
  return DAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] ?? '';
}

export function extractionPrompt(transcript: string, people: Person[], today: string): string {
  return [
    'Kamu asisten rapat. Dari transkrip, ambil HANYA komitmen atau tugas yang eksplisit.',
    'Aturan:',
    '1. quote HARUS potongan persis dari transkrip (tanpa mengubah kata).',
    '2. Setiap komitmen yang jelas wajib dikeluarkan sebagai tugas terpisah; jangan menggabungkan dua komitmen.',
    '3. due_date hanya diisi kalau transkrip menyebut waktu. Format YYYY-MM-DD. Hari ini ' +
      today + ' (' + weekdayName(today) + '). besok = +1 hari, lusa = +2 hari, minggu depan = +7 hari, nama hari = hari terdekat berikutnya, akhir bulan = tanggal terakhir bulan berjalan. Tanggal tanpa tahun memakai tahun berjalan.',
    '4. owner_name hanya dari daftar peserta berikut: ' +
      people.map((p) => p.name).join(', ') +
      '. Kalau komitmen tetap jelas tetapi pemiliknya tidak ada di daftar, JANGAN buang tugasnya: keluarkan tugas dengan owner_name null.',
    '5. Pertanyaan, diskusi, usulan, atau janji samar tanpa objek kerja jelas (mis. "nanti saya tanyakan") bukan komitmen. Jangan mengarang tugas. Kalau tidak ada komitmen, kembalikan array kosong.',
    '6. Maksimal 12 tugas.',
    'Jawab HANYA JSON: {"tasks":[{"title":"...","owner_name":"...|null","due_date":"YYYY-MM-DD|null","priority":1,"quote":"...","confidence":0.0}]}',
    'Transkrip:',
    transcript.slice(0, 12_000),
  ].join('\n');
}

function parseJson(text: string): unknown {
  const match = text.match(/\{[\s\S]*\}/);
  return JSON.parse(match ? match[0] : text);
}

async function tryModel(
  modelId: string,
  model: LanguageModel,
  transcript: string,
  people: Person[],
  today: string
): Promise<Proposal[] | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const { text } = await generateText({
      model,
      temperature: 0,
      abortSignal: controller.signal,
      messages: [{ role: 'user', content: extractionPrompt(transcript, people, today) }],
    });
    const raw = parseJson(text) as { tasks?: unknown };
    return Array.isArray(raw.tasks) ? (raw.tasks as Proposal[]) : null;
  } catch (error) {
    console.error(`[ai] ${modelId} gagal:`, error instanceof Error ? error.message : error);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Rantai model: primer -> fallback -> null (pemanggil memakai aturan deterministik).
 * Perpindahan hanya pada kuota habis, galat server, timeout, atau output tidak valid.
 */
export async function extractWithModel(
  transcript: string,
  people: Person[],
  today: string
): Promise<ModelResult | null> {
  if (!env.geminiKey) return null;

  const provider = createGoogleGenerativeAI({ apiKey: env.geminiKey });
  for (const modelId of [env.geminiPrimary, env.geminiFallback]) {
    const proposals = await tryModel(modelId, provider(modelId), transcript, people, today);
    if (proposals) return { proposals, source: 'gemini', model: modelId };
  }
  return { proposals: [], source: 'fallback', model: 'none', error: 'semua model gagal' };
}

export function summaryPrompt(transcript: string): string {
  return [
    'Kamu notulis rapat. Ringkas transkrip berikut dalam Bahasa Indonesia, maksimal 6 poin.',
    'Ambil hanya keputusan, pokok bahasan, dan tindak lanjut yang benar-benar disebut.',
    'Jangan menambah fakta, angka, nama, atau tanggal yang tidak ada di transkrip.',
    'Format: setiap poin satu baris diawali "- ", tanpa judul.',
    'Transkrip:',
    transcript.slice(0, 12_000),
  ].join('\n');
}

async function trySummary(
  modelId: string,
  model: LanguageModel,
  transcript: string
): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const { text } = await generateText({
      model,
      temperature: 0,
      abortSignal: controller.signal,
      messages: [{ role: 'user', content: summaryPrompt(transcript) }],
    });
    const summary = text.trim().slice(0, 2_000);
    return summary.length >= 10 ? summary : null;
  } catch (error) {
    console.error(
      `[ai] ringkasan ${modelId} gagal:`,
      error instanceof Error ? error.message : error
    );
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/** Ringkasan hanya untuk tampilan; tidak pernah mengubah tugas atau aturan agen. */
export async function summarizeWithModel(transcript: string): Promise<string | null> {
  if (!env.geminiKey || transcript.trim().length < 40) return null;
  const provider = createGoogleGenerativeAI({ apiKey: env.geminiKey });
  for (const modelId of [env.geminiPrimary, env.geminiFallback]) {
    const summary = await trySummary(modelId, provider(modelId), transcript);
    if (summary) return summary;
  }
  return null;
}
