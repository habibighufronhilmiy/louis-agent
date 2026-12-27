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
  attachTranscript,
  createOnlineMeeting,
  sendOnlineInvites,
} from '@/features/meetings/online';
import { submitTaskStatus, type TaskAction } from '@/features/tasks/service';
import { editTask } from '@/features/tasks/edit';
import { createPerson } from '@/features/people/service';
import { getDb, mutate } from '@/lib/db';
import { today } from '@/lib/date';
import { getSession, type SessionUser } from '@/lib/session';

function text(formData: FormData, key: string, fallback = ''): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value : fallback;
}

function revalidateAll(): void {
  for (const path of ['/', '/tasks', '/approvals', '/audit', '/people']) revalidatePath(path);
}

async function requirePmOrRedirect(errorUrl: string): Promise<SessionUser> {
  const session = await getSession();
  if (!session || !session.active || session.role !== 'pm') {
    redirect(errorUrl);
  }
  return session;
}

export async function createMeetingAction(formData: FormData): Promise<void> {
  await requirePmOrRedirect(`/meetings/new?err=${encodeURIComponent('Masuk sebagai PM untuk membuat rapat')}`);
  const title = text(formData, 'title').trim();
  const transcript = text(formData, 'transcript').trim();
  if (!title || transcript.length < 40) {
    redirect('/meetings/new?err=1');
  }
  const id = await createMeeting({
    title,
    date: text(formData, 'date') || today(),
    transcript,
  });
  revalidateAll();
  redirect(`/meetings/${id}`);
}

export async function extractMeetingAction(formData: FormData): Promise<void> {
  const meetingId = text(formData, 'meetingId');
  await requirePmOrRedirect(
    `/meetings/${meetingId}?err=${encodeURIComponent('Masuk sebagai PM untuk menjalankan Louis')}`
  );
  await extractMeeting(meetingId);
  revalidateAll();
  revalidatePath(`/meetings/${meetingId}`);
  redirect(`/meetings/${meetingId}`);
}

export async function approveDraftsAction(formData: FormData): Promise<void> {
  const meetingId = text(formData, 'meetingId');
  const session = await requirePmOrRedirect(
    `/meetings/${meetingId}?err=${encodeURIComponent('Masuk sebagai PM untuk menyetujui usulan')}`
  );
  const db = await getDb();
  const drafts = db.tasks.filter((t) => t.meetingId === meetingId && t.status === 'draft');

  const edits: DraftEdit[] = drafts.map((task) => ({
    id: task.id,
    keep: formData.get(`keep_${task.id}`) === 'on',
    confirm: formData.get(`confirm_${task.id}`) === 'on',
    title: text(formData, `title_${task.id}`, task.title),
    ownerId: text(formData, `owner_${task.id}`, task.ownerId ?? ''),
    dueDate: text(formData, `due_${task.id}`, task.dueDate ?? ''),
  }));

  const result = await approveDrafts(meetingId, edits, session.name);
  if (!result.ok) {
    redirect(`/meetings/${meetingId}?err=${encodeURIComponent(result.error)}`);
  }
  revalidateAll();
  revalidatePath(`/meetings/${meetingId}`);
  redirect(`/meetings/${meetingId}?saved=1`);
}

export async function decideApprovalAction(formData: FormData): Promise<void> {
  const session = await requirePmOrRedirect(
    `/approvals?failed=1&reason=${encodeURIComponent('Masuk sebagai PM untuk memutuskan persetujuan')}`
  );
  const hasSubject = formData.has('subject');
  const hasBody = formData.has('body');
  const result = await decideApproval(
    text(formData, 'approvalId'),
    text(formData, 'decision') === 'reject' ? 'reject' : 'approve',
    {
      subject: hasSubject ? text(formData, 'subject') : undefined,
      body: hasBody ? text(formData, 'body') : undefined,
      actor: session.name,
    }
  );
  revalidateAll();

  const detail = `&reason=${encodeURIComponent(result.reason)}`;
  redirect(`/approvals?${result.outcome}=1${detail}`);
}

export async function runChaseAction(formData: FormData): Promise<void> {
  await requirePmOrRedirect(
    `/approvals?failed=1&reason=${encodeURIComponent('Masuk sebagai PM untuk menjalankan penjadwal')}`
  );
  const force = formData.get('force') === 'on';
  const policy = force ? { ...POLICY, workStartHour: 0, workEndHour: 24 } : POLICY;
  const summary = await mutate((db) => runChase(db, { policy }));
  revalidateAll();
  redirect(`/approvals?chase=${summary.proposed}`);
}

export async function submitTaskStatusAction(formData: FormData): Promise<void> {
  const token = text(formData, 'token');
  const action = (text(formData, 'action') || 'done') as TaskAction;
  const result = await submitTaskStatus(token, action, text(formData, 'evidence'));
  revalidateAll();
  if (!result.ok) {
    redirect(`/t/${token}?err=${encodeURIComponent(result.error)}`);
  }
  redirect(`/t/${token}?ok=1`);
}

export async function updateTaskAction(formData: FormData): Promise<void> {
  const taskId = text(formData, 'taskId');
  const session = await requirePmOrRedirect(
    `/tasks/${taskId}?err=${encodeURIComponent('Masuk sebagai PM untuk mengubah tugas')}`
  );
  const result = await editTask(
    taskId,
    {
      title: text(formData, 'title'),
      ownerId: text(formData, 'ownerId'),
      dueDate: text(formData, 'dueDate'),
      cancel: text(formData, 'intent') === 'cancel',
    },
    session.name
  );
  revalidateAll();
  revalidatePath(`/tasks/${taskId}`);
  if (!result.ok) {
    redirect(`/tasks/${taskId}?err=${encodeURIComponent(result.error)}`);
  }
  redirect(`/tasks/${taskId}?saved=1`);
}

export async function createPersonAction(formData: FormData): Promise<void> {
  await requirePmOrRedirect(
    `/people?err=${encodeURIComponent('Masuk sebagai PM untuk menambah anggota')}`
  );
  const result = await createPerson({
    name: text(formData, 'name'),
    email: text(formData, 'email'),
    managerId: text(formData, 'managerId'),
  });
  revalidateAll();
  revalidatePath('/people');
  if (!result.ok) {
    redirect(`/people?err=${encodeURIComponent(result.error)}`);
  }
  redirect('/people?saved=1');
}

export async function createOnlineMeetingAction(formData: FormData): Promise<void> {
  const session = await requirePmOrRedirect(
    `/meetings/online?err=${encodeURIComponent('Masuk sebagai PM untuk membuat rapat online')}`
  );
  const attendeeIds = formData
    .getAll('attendees')
    .filter((value): value is string => typeof value === 'string');

  const result = await createOnlineMeeting({
    title: text(formData, 'title'),
    date: text(formData, 'date'),
    startTime: text(formData, 'startTime'),
    durationMinutes: Number(text(formData, 'durationMinutes') || '60'),
    attendeeIds,
  });
  if (!result.ok) {
    redirect(`/meetings/online?err=${encodeURIComponent(result.error)}`);
  }

  const db = await getDb();
  const invites = await sendOnlineInvites(result.meeting, db.people, session.name);
  revalidateAll();
  revalidatePath(`/meetings/${result.meeting.id}`);

  const params = new URLSearchParams({
    saved: 'online',
    invited: String(invites.sent),
    failed: String(invites.failed),
  });
  if (invites.skipped) params.set('reason', invites.skipped);
  redirect(`/meetings/${result.meeting.id}?${params.toString()}`);
}

export async function attachTranscriptAction(formData: FormData): Promise<void> {
  const meetingId = text(formData, 'meetingId');
  await requirePmOrRedirect(
    `/meetings/${meetingId}?err=${encodeURIComponent('Masuk sebagai PM untuk menyimpan transkrip')}`
  );
  const result = await attachTranscript(meetingId, text(formData, 'transcript'));
  revalidateAll();
  revalidatePath(`/meetings/${meetingId}`);
  if (!result.ok) {
    redirect(`/meetings/${meetingId}?err=${encodeURIComponent(result.error)}`);
  }
  redirect(`/meetings/${meetingId}?saved=transcript`);
}
