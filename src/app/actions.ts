'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { runChase } from '@/features/agent/chase';
import { POLICY } from '@/features/agent/policy';
import { decideApproval } from '@/features/approvals/service';
import {
  approveDrafts,
  createMeeting,
  extractMeeting,
  type DraftEdit,
} from '@/features/meetings/service';
import {
  createPerson,
  setPersonActive,
  updatePerson,
  type PersonRole,
} from '@/features/people/service';
import { editTask } from '@/features/tasks/edit';
import { submitTaskStatus, type TaskAction } from '@/features/tasks/service';
import { requirePm } from '@/lib/auth';
import { getDb, mutate } from '@/lib/db';
import { today } from '@/lib/date';
import { sendMail } from '@/lib/email';
import { env } from '@/lib/env';

function text(formData: FormData, key: string, fallback = ''): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value : fallback;
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'Terjadi kesalahan tak terduga. Coba lagi.';
}

/** Ubah kegagalan penyimpanan/model menjadi banner, bukan halaman galat. */
async function attempt<T>(fn: () => Promise<T>, onError: (message: string) => never): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    return onError(errorMessage(error));
  }
}

function revalidateAll(): void {
  for (const path of ['/', '/tasks', '/approvals', '/audit', '/people']) revalidatePath(path);
}

function roleFrom(value: string): PersonRole {
  return value === 'pm' ? 'pm' : 'member';
}

export async function createMeetingAction(formData: FormData): Promise<void> {
  await requirePm();
  const title = text(formData, 'title').trim();
  const transcript = text(formData, 'transcript').trim();
  if (!title || transcript.length < 40) {
    redirect('/meetings/new?err=1');
  }
  const id = await attempt(
    () =>
      createMeeting({
        title,
        date: text(formData, 'date') || today(),
        transcript,
      }),
    (message) => redirect(`/meetings/new?err=${encodeURIComponent(message)}`)
  );
  revalidateAll();
  redirect(`/meetings/${id}`);
}

export async function extractMeetingAction(formData: FormData): Promise<void> {
  await requirePm();
  const meetingId = text(formData, 'meetingId');
  await attempt(
    () => extractMeeting(meetingId),
    (message) => redirect(`/meetings/${meetingId}?err=${encodeURIComponent(message)}`)
  );
  revalidateAll();
  revalidatePath(`/meetings/${meetingId}`);
  redirect(`/meetings/${meetingId}`);
}

export async function approveDraftsAction(formData: FormData): Promise<void> {
  const viewer = await requirePm();
  const meetingId = text(formData, 'meetingId');
  const db = await attempt(
    () => getDb(),
    (message) => redirect(`/meetings/${meetingId}?err=${encodeURIComponent(message)}`)
  );
  const drafts = db.tasks.filter((t) => t.meetingId === meetingId && t.status === 'draft');

  const edits: DraftEdit[] = drafts.map((task) => ({
    id: task.id,
    keep: formData.get(`keep_${task.id}`) === 'on',
    confirm: formData.get(`confirm_${task.id}`) === 'on',
    title: text(formData, `title_${task.id}`, task.title),
    ownerId: text(formData, `owner_${task.id}`, task.ownerId ?? ''),
    dueDate: text(formData, `due_${task.id}`, task.dueDate ?? ''),
  }));

  const result = await attempt(
    () => approveDrafts(meetingId, edits, viewer.name),
    (message) => redirect(`/meetings/${meetingId}?err=${encodeURIComponent(message)}`)
  );
  if (!result.ok) {
    redirect(`/meetings/${meetingId}?err=${encodeURIComponent(result.error)}`);
  }
  revalidateAll();
  revalidatePath(`/meetings/${meetingId}`);
  redirect(`/meetings/${meetingId}?saved=1`);
}

export async function decideApprovalAction(formData: FormData): Promise<void> {
  const viewer = await requirePm();
  const hasSubject = formData.has('subject');
  const hasBody = formData.has('body');
  const result = await attempt(
    () =>
      decideApproval(
        text(formData, 'approvalId'),
        text(formData, 'decision') === 'reject' ? 'reject' : 'approve',
        {
          subject: hasSubject ? text(formData, 'subject') : undefined,
          body: hasBody ? text(formData, 'body') : undefined,
        },
        viewer.name
      ),
    (message) => redirect(`/approvals?err=${encodeURIComponent(message)}`)
  );
  revalidateAll();

  const detail = `&reason=${encodeURIComponent(result.reason)}`;
  redirect(`/approvals?${result.outcome}=1${detail}`);
}

export async function runChaseAction(formData: FormData): Promise<void> {
  await requirePm();
  const force = formData.get('force') === 'on';
  const policy = force ? { ...POLICY, workStartHour: 0, workEndHour: 24 } : POLICY;
  const summary = await attempt(
    () => mutate((db) => runChase(db, { policy })),
    (message) => redirect(`/approvals?err=${encodeURIComponent(message)}`)
  );
  revalidateAll();
  redirect(`/approvals?chase=${summary.proposed}`);
}

export async function submitTaskStatusAction(formData: FormData): Promise<void> {
  const token = text(formData, 'token');
  const action = (text(formData, 'action') || 'done') as TaskAction;
  const result = await attempt(
    () =>
      submitTaskStatus(
        token,
        action,
        text(formData, 'evidence'),
        Number(text(formData, 'days') || '3')
      ),
    (message) => redirect(`/t/${token}?err=${encodeURIComponent(message)}`)
  );
  revalidateAll();
  if (!result.ok) {
    redirect(`/t/${token}?err=${encodeURIComponent(result.error)}`);
  }
  redirect(`/t/${token}?ok=1`);
}

export async function updateTaskAction(formData: FormData): Promise<void> {
  const viewer = await requirePm();
  const taskId = text(formData, 'taskId');
  const result = await attempt(
    () =>
      editTask(
        taskId,
        {
          title: text(formData, 'title'),
          ownerId: text(formData, 'ownerId'),
          dueDate: text(formData, 'dueDate'),
          cancel: text(formData, 'intent') === 'cancel',
        },
        viewer.name
      ),
    (message) => redirect(`/tasks/${taskId}?err=${encodeURIComponent(message)}`)
  );
  revalidateAll();
  revalidatePath(`/tasks/${taskId}`);
  if (!result.ok) {
    redirect(`/tasks/${taskId}?err=${encodeURIComponent(result.error)}`);
  }
  redirect(`/tasks/${taskId}?saved=1`);
}

export async function createPersonAction(formData: FormData): Promise<void> {
  const viewer = await requirePm();
  const email = text(formData, 'email').trim().toLowerCase();
  const result = await attempt(
    () =>
      createPerson({
        name: text(formData, 'name'),
        email,
        managerId: text(formData, 'managerId'),
        role: roleFrom(text(formData, 'role')),
      }),
    (message) => redirect(`/people?err=${encodeURIComponent(message)}`)
  );
  revalidateAll();
  revalidatePath('/people');
  if (!result.ok) {
    redirect(`/people?err=${encodeURIComponent(result.error)}`);
  }

  let invited = false;
  if (env.brevoKey) {
    const site = env.siteUrl.replace(/\/$/, '');
    const sent = await sendMail({
      to: email,
      subject: 'Undangan memakai Louis',
      body: [
        'Halo,',
        '',
        `${viewer.name} menambahkan email ini ke tim di Louis, agen tindak lanjut rapat.`,
        `Buka ${site}/register lalu daftar dengan email ini, atau masuk dengan Google memakai email yang sama.`,
        `Setelah masuk, daftar tugas Anda ada di ${site}/tasks/mine.`,
        '',
        '— Louis',
      ].join('\n'),
    });
    invited = sent.delivered;
  }
  redirect(`/people?saved=1${invited ? '&invited=1' : ''}`);
}

export async function updatePersonAction(formData: FormData): Promise<void> {
  await requirePm();
  const id = text(formData, 'personId');
  const result = await attempt(
    () =>
      updatePerson(id, {
        name: text(formData, 'name'),
        email: text(formData, 'email'),
        managerId: text(formData, 'managerId'),
        role: roleFrom(text(formData, 'role')),
      }),
    (message) => redirect(`/people?err=${encodeURIComponent(message)}`)
  );
  revalidateAll();
  revalidatePath('/people');
  if (!result.ok) {
    redirect(`/people?err=${encodeURIComponent(result.error)}`);
  }
  redirect('/people?saved=1&updated=1');
}

export async function togglePersonAction(formData: FormData): Promise<void> {
  await requirePm();
  const id = text(formData, 'personId');
  const active = text(formData, 'active') === 'true';
  const result = await attempt(
    () => setPersonActive(id, active),
    (message) => redirect(`/people?err=${encodeURIComponent(message)}`)
  );
  revalidateAll();
  revalidatePath('/people');
  if (!result.ok) {
    redirect(`/people?err=${encodeURIComponent(result.error)}`);
  }
  redirect(`/people?saved=1&toggled=1`);
}
