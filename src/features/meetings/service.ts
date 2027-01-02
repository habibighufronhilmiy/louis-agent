import { runExtraction } from '@/features/agent/extract';
import { decideDraft } from '@/features/meetings/gate1';
import { summarizeTranscript } from '@/features/meetings/summary';
import { getDb, mutate } from '@/lib/db';
import { newId, nowIso } from '@/lib/ids';
import { currentUser } from '@/lib/session';
import { DEFAULT_WORKSPACE_ID } from '@/lib/tenancy';
import type { Meeting, Task } from '@/lib/types';
import { OPEN_STATUSES } from '@/lib/types';

export async function createMeeting(
  input: {
    title: string;
    date: string;
    transcript: string;
  },
  workspaceId: string = DEFAULT_WORKSPACE_ID
): Promise<string> {
  return mutate((db) => {
    const meeting: Meeting = {
      id: newId('m'),
      title: input.title.slice(0, 120),
      date: input.date,
      transcript: input.transcript.slice(0, 40_000),
      status: 'drafted',
      trace: [],
      createdAt: nowIso(),
      workspaceId,
    };
    db.meetings.unshift(meeting);
    return meeting.id;
  }, workspaceId);
}

export async function extractMeeting(
  meetingId: string,
  workspaceId: string = DEFAULT_WORKSPACE_ID
): Promise<number> {
  const db = await getDb(workspaceId);
  const meeting = db.meetings.find((m) => m.id === meetingId);
  if (!meeting) throw new Error('Rapat tidak ditemukan');

  const openTasks = db.tasks.filter((t) => OPEN_STATUSES.includes(t.status));
  const result = await runExtraction({
    meeting,
    people: db.people,
    openTasks,
  });

  return mutate((draft) => {
    const target = draft.meetings.find((m) => m.id === meetingId);
    if (!target) throw new Error('Rapat tidak ditemukan');

    draft.tasks = draft.tasks.filter((t) => t.meetingId !== meetingId || t.status !== 'draft');

    for (const d of result.drafts) {
      const task: Task = {
        id: newId('t'),
        meetingId,
        workspaceId,
        title: d.title,
        ownerId: d.ownerId,
        ownerName: d.ownerName,
        dueDate: d.dueDate,
        priority: d.priority,
        quote: d.quote,
        confidence: d.confidence,
        status: 'draft',
        recurring: d.recurring,
        evidence: null,
        reminderCount: 0,
        lastNudgeAt: null,
        escalatedAt: null,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      draft.tasks.unshift(task);
      draft.events.push({
        id: newId('e'),
        taskId: task.id,
        type: 'created',
        actor: 'louis',
        note: d.note ? `Diusulkan dari transkrip. ${d.note}` : 'Diusulkan dari transkrip',
        at: nowIso(),
      });
    }

    target.trace = result.trace;
    target.status = 'extracted';
    return result.drafts.length;
  }, workspaceId);
}

export type SaveNotesResult =
  | { ok: true; extracted: boolean; summary: string }
  | { ok: false; error: string };

/**
 * Menyimpan transkrip dari pencatatan langsung, membuat ringkasan, lalu
 * menjalankan ekstraksi selama rapat belum disetujui. Tugas tetap draft
 * sampai PM menyetujuinya di Gerbang 1.
 */
export async function saveMeetingNotes(
  meetingId: string,
  rawTranscript: string,
  workspaceId: string = DEFAULT_WORKSPACE_ID
): Promise<SaveNotesResult> {
  const transcript = rawTranscript.trim().slice(0, 40_000);
  if (transcript.length < 40) {
    return {
      ok: false,
      error: 'Transkrip minimal 40 karakter supaya Louis bisa menyaring komitmen',
    };
  }
  const db = await getDb(workspaceId);
  const existing = db.meetings.find((m) => m.id === meetingId);
  if (!existing) return { ok: false, error: 'Rapat tidak ditemukan' };

  const summary = await summarizeTranscript(transcript);
  const shouldExtract = existing.status !== 'approved';
  await mutate((draft) => {
    const meeting = draft.meetings.find((m) => m.id === meetingId);
    if (!meeting) return;
    meeting.transcript = transcript;
    meeting.summary = summary;
  }, workspaceId);

  if (shouldExtract) {
    await extractMeeting(meetingId, workspaceId);
  }
  return { ok: true, extracted: shouldExtract, summary };
}

export type DraftEdit = {
  id: string;
  keep: boolean;
  /** Centang "sudah saya periksa" untuk usulan berkeyakinan rendah. */
  confirm: boolean;
  title: string;
  ownerId: string;
  dueDate: string;
};

export type ApproveResult = { ok: true; approved: number } | { ok: false; error: string };

/**
 * Gerbang 1: manusia menyetujui, mengubah, atau membuang sebelum tugas aktif.
 *
 * Usulan keyakinan rendah hanya bisa disimpan bila barisnya dicentang periksa
 * (`docs/05`). Kalau ada satu saja yang belum dicentang, tidak ada tugas yang
 * tersimpan sama sekali supaya form tidak terisi separuh.
 */
export async function approveDrafts(
  meetingId: string,
  edits: DraftEdit[],
  actor = currentUser.name,
  workspaceId: string = DEFAULT_WORKSPACE_ID
): Promise<ApproveResult> {
  return mutate((db) => {
    const targets = edits.flatMap((edit) => {
      const task = db.tasks.find((t) => t.id === edit.id && t.status === 'draft');
      return task ? [{ edit, task }] : [];
    });

    for (const { edit, task } of targets) {
      const decision = decideDraft(task, { keep: edit.keep, confirm: edit.confirm });
      if (!decision.ok) return { ok: false as const, error: decision.error };
    }

    let approved = 0;
    for (const { edit, task } of targets) {
      if (!edit.keep) {
        task.status = 'dropped';
        task.updatedAt = nowIso();
        db.events.push({
          id: newId('e'),
          taskId: task.id,
          type: 'dropped',
          actor,
          note: 'Dibuang di gerbang review',
          at: nowIso(),
        });
        continue;
      }

      const owner = db.people.find((p) => p.id === edit.ownerId);
      task.title = edit.title.trim().slice(0, 160) || task.title;
      task.ownerId = owner?.id ?? null;
      task.ownerName = owner?.name ?? 'Belum ditentukan';
      task.dueDate = edit.dueDate || null;
      task.status = owner ? 'assigned' : 'unassigned';
      task.updatedAt = nowIso();
      approved += 1;
      db.events.push({
        id: newId('e'),
        taskId: task.id,
        type: 'approved',
        actor,
        note: owner ? `Disetujui untuk ${owner.name}` : 'Disetujui tanpa pemilik',
        at: nowIso(),
      });
    }

    const meeting = db.meetings.find((m) => m.id === meetingId);
    if (meeting) meeting.status = 'approved';
    return { ok: true as const, approved };
  }, workspaceId);
}
