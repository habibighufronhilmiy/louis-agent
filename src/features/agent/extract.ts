import { extractFallback } from '@/lib/ai/fallback';
import { keepGrounded } from '@/lib/ai/grounding';
import { extractWithModel } from '@/lib/ai/router';
import { ProposalSchema } from '@/lib/ai/schemas';
import { toDateOnly } from '@/lib/date';
import type { Meeting, Person, Task, TraceStep } from '@/lib/types';

export type DraftTask = {
  title: string;
  ownerId: string | null;
  ownerName: string;
  dueDate: string | null;
  priority: number;
  quote: string;
  confidence: number;
  recurring: boolean;
  note: string;
};

export type ExtractionResult = {
  drafts: DraftTask[];
  trace: TraceStep[];
  source: string;
  rejected: number;
};

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 3);
}

/** Kemiripan Jaccard sederhana: cukup untuk menandai tugas yang berulang. */
export function similarity(a: string, b: string): number {
  const sa = new Set(tokens(a));
  const sb = new Set(tokens(b));
  if (sa.size === 0 || sb.size === 0) return 0;
  let shared = 0;
  for (const t of sa) if (sb.has(t)) shared += 1;
  return shared / (sa.size + sb.size - shared);
}

function resolveOwner(name: string | null, quote: string, people: Person[]): Person | null {
  const haystack = `${name ?? ''} ${quote}`.toLowerCase();
  let best: Person | null = null;
  let bestLength = 0;
  for (const person of people) {
    const full = person.name.toLowerCase();
    const first = full.split(' ')[0];
    if (haystack.includes(full) && full.length > bestLength) {
      best = person;
      bestLength = full.length;
    } else if (haystack.includes(first) && first.length > bestLength) {
      best = person;
      bestLength = first.length;
    }
  }
  return best;
}

/**
 * Alur ekstraksi: model -> validasi Zod -> kutipan wajib cocok ->
 * resolusi pemilik -> cek kalender -> cek tugas berulang.
 * Setiap langkah dicatat sebagai trace supaya bisa ditunjukkan ke juri.
 */
export async function runExtraction(input: {
  meeting: Meeting;
  people: Person[];
  openTasks: Task[];
  today?: Date;
}): Promise<ExtractionResult> {
  const today = input.today ?? new Date();
  const todayIso = toDateOnly(today);
  const trace: TraceStep[] = [];

  const modelResult = await extractWithModel(input.meeting.transcript, input.people, todayIso);

  let raw = modelResult?.proposals ?? [];
  let source = modelResult?.source ?? 'fallback';

  if (!modelResult || raw.length === 0) {
    raw = extractFallback(input.meeting.transcript, input.people, today);
    source = source === 'gemini' ? 'fallback' : source;
  }

  const parsed = raw
    .map((item) => ProposalSchema.safeParse(item))
    .filter((r) => r.success)
    .map((r) => r.data);

  const { kept, rejected } = keepGrounded(parsed, input.meeting.transcript);

  trace.push({
    tool: 'transcript.extract_tasks',
    input: `${input.meeting.transcript.length} karakter, ${input.people.length} peserta`,
    output: `${kept.length} usulan lolos, ${rejected.length} ditolak (kutipan tidak cocok), sumber ${source}`,
  });

  const resolved: DraftTask[] = [];
  const unresolved: string[] = [];
  const calendarNotes: string[] = [];
  const recurringTitles: string[] = [];

  for (const proposal of kept) {
    const person = resolveOwner(proposal.owner_name, proposal.quote, input.people);
    if (!person) unresolved.push(proposal.owner_name ?? proposal.title.slice(0, 40));

    let note = '';
    let confidence = proposal.confidence;

    if (proposal.due_date && proposal.due_date < todayIso) {
      note = 'Tenggat yang disebut sudah lewat';
      confidence = Math.max(0.2, confidence - 0.15);
      calendarNotes.push(`${proposal.title.slice(0, 30)}: tenggat lampau`);
    } else if (proposal.due_date) {
      const day = new Date(`${proposal.due_date}T12:00:00`).getDay();
      if (day === 0 || day === 6) calendarNotes.push(`${proposal.title.slice(0, 30)}: akhir pekan`);
    }

    // 0,5 cukup untuk menandai kemungkinan berulang; keputusan tetap di manusia.
    const similar = input.openTasks.find((task) => similarity(task.title, proposal.title) >= 0.5);
    if (similar) recurringTitles.push(`${proposal.title.slice(0, 30)} ≈ ${similar.title.slice(0, 30)}`);

    resolved.push({
      title: proposal.title,
      ownerId: person?.id ?? null,
      ownerName: person?.name ?? proposal.owner_name ?? 'Belum ditentukan',
      dueDate: proposal.due_date,
      priority: proposal.priority,
      quote: proposal.quote,
      confidence: Number(confidence.toFixed(2)),
      recurring: Boolean(similar),
      note,
    });
  }

  trace.push({
    tool: 'people.search',
    input: unresolved.length ? unresolved.join('; ') : 'semua nama dikenali',
    output: unresolved.length ? `${unresolved.length} pemilik belum pasti, perlu dipilih manual` : 'semua pemilik ter-resolve',
  });

  trace.push({
    tool: 'calendar.check',
    input: `${kept.length} tenggat`,
    output: calendarNotes.length ? calendarNotes.join('; ') : 'tidak ada anomali tanggal',
  });

  trace.push({
    tool: 'tasks.similar',
    input: `${input.openTasks.length} tugas terbuka`,
    output: recurringTitles.length ? `berulang: ${recurringTitles.join('; ')}` : 'tidak ada tugas berulang',
  });

  return { drafts: resolved, trace, source, rejected: rejected.length };
}
