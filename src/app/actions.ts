'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { runChase } from '@/features/agent/chase';
import { POLICY } from '@/features/agent/policy';
import { decideApproval } from '@/features/approvals/service';
import { resolveAuthOrigin, safeNextPath, translateAuthError } from '@/features/auth/view';
import {
  approveDrafts,
  createMeeting,
  extractMeeting,
  saveMeetingNotes,
  type DraftEdit,
} from '@/features/meetings/service';
import {
  attachTranscript,
  createOnlineMeeting,
  sendOnlineInvites,
} from '@/features/meetings/online';
import { submitTaskStatus, type TaskAction } from '@/features/tasks/service';
import { editTask } from '@/features/tasks/edit';
import { createPerson, setPersonActive, setInviteStatus, updatePerson } from '@/features/people/service';
import {
  createWorkspaceForEmail,
  deleteWorkspace,
  renameWorkspace,
} from '@/features/workspaces/service';
import { getDb, mutate } from '@/lib/db';
import { today } from '@/lib/date';
import { sendMail } from '@/lib/email';
import { env } from '@/lib/env';
import { getSession, type SessionUser } from '@/lib/session';
import { createServerAuthClient, isAuthEnabled } from '@/lib/supabase/auth';
import { DEFAULT_WORKSPACE_ID, workspaceIdOf } from '@/lib/tenancy';
import { signInviteToken, verifyTaskToken } from '@/lib/token';

function text(formData: FormData, key: string, fallback = ''): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value : fallback;
}

function revalidateAll(): void {
  for (const path of ['/', '/tasks', '/tasks/mine', '/approvals', '/audit', '/people']) {
    revalidatePath(path);
  }
}

function workspaceOf(session: SessionUser): string {
  return session.workspaceId ?? DEFAULT_WORKSPACE_ID;
}

async function requirePmOrRedirect(errorUrl: string): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect(errorUrl);
  if (!session.workspaceId) redirect('/onboarding');
  if (!session.active || session.role !== 'pm') {
    redirect(errorUrl);
  }
  return session;
}

export async function createMeetingAction(formData: FormData): Promise<void> {
  const session = await requirePmOrRedirect(`/meetings/new?err=${encodeURIComponent('Masuk sebagai PM untuk membuat rapat')}`);
  const title = text(formData, 'title').trim();
  const transcript = text(formData, 'transcript').trim();
  if (!title || transcript.length < 40) {
    redirect('/meetings/new?err=1');
  }
  const id = await createMeeting(
    {
      title,
      date: text(formData, 'date') || today(),
      transcript,
    },
    workspaceOf(session)
  );
  revalidateAll();
  redirect(`/meetings/${id}`);
}

export async function extractMeetingAction(formData: FormData): Promise<void> {
  const meetingId = text(formData, 'meetingId');
  const session = await requirePmOrRedirect(
    `/meetings/${meetingId}?err=${encodeURIComponent('Masuk sebagai PM untuk menjalankan Louis')}`
  );
  await extractMeeting(meetingId, workspaceOf(session));
  revalidateAll();
  revalidatePath(`/meetings/${meetingId}`);
  redirect(`/meetings/${meetingId}`);
}

export async function approveDraftsAction(formData: FormData): Promise<void> {
  const meetingId = text(formData, 'meetingId');
  const session = await requirePmOrRedirect(
    `/meetings/${meetingId}?err=${encodeURIComponent('Masuk sebagai PM untuk menyetujui usulan')}`
  );
  const workspaceId = workspaceOf(session);
  const db = await getDb(workspaceId);
  const drafts = db.tasks.filter((t) => t.meetingId === meetingId && t.status === 'draft');

  const edits: DraftEdit[] = drafts.map((task) => ({
    id: task.id,
    keep: formData.get(`keep_${task.id}`) === 'on',
    confirm: formData.get(`confirm_${task.id}`) === 'on',
    title: text(formData, `title_${task.id}`, task.title),
    ownerId: text(formData, `owner_${task.id}`, task.ownerId ?? ''),
    dueDate: text(formData, `due_${task.id}`, task.dueDate ?? ''),
  }));

  const result = await approveDrafts(meetingId, edits, session.name, workspaceId);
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
    },
    workspaceOf(session)
  );
  revalidateAll();

  const detail = `&reason=${encodeURIComponent(result.reason)}`;
  redirect(`/approvals?${result.outcome}=1${detail}`);
}

export async function runChaseAction(formData: FormData): Promise<void> {
  const session = await requirePmOrRedirect(
    `/approvals?failed=1&reason=${encodeURIComponent('Masuk sebagai PM untuk menjalankan penjadwal')}`
  );
  const force = formData.get('force') === 'on';
  const policy = force ? { ...POLICY, workStartHour: 0, workEndHour: 24 } : POLICY;
  const summary = await mutate((db) => runChase(db, { policy }), workspaceOf(session));
  revalidateAll();
  redirect(`/approvals?chase=${summary.proposed}`);
}

export async function submitTaskStatusAction(formData: FormData): Promise<void> {
  const token = text(formData, 'token');
  const action = (text(formData, 'action') || 'done') as TaskAction;
  const rawDays = text(formData, 'days').trim();
  const days = rawDays ? Number(rawDays) : 3;
  const verified = verifyTaskToken(token);
  let workspaceId = DEFAULT_WORKSPACE_ID;
  if (verified) {
    const raw = await getDb();
    const task = raw.tasks.find((t) => t.id === verified.taskId);
    if (task) workspaceId = workspaceIdOf(task);
  }
  const result = await submitTaskStatus(
    token,
    action,
    text(formData, 'evidence'),
    days,
    workspaceId
  );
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
    session.name,
    workspaceOf(session)
  );
  revalidateAll();
  revalidatePath(`/tasks/${taskId}`);
  if (!result.ok) {
    redirect(`/tasks/${taskId}?err=${encodeURIComponent(result.error)}`);
  }
  redirect(`/tasks/${taskId}?saved=1`);
}

export async function createPersonAction(formData: FormData): Promise<void> {
  const session = await requirePmOrRedirect(
    `/people?err=${encodeURIComponent('Masuk sebagai PM untuk menambah anggota')}`
  );
  const workspaceId = workspaceOf(session);
  const name = text(formData, 'name');
  const email = text(formData, 'email').trim().toLowerCase();
  const all = await getDb();
  if (all.people.some((p) => p.email.trim().toLowerCase() === email)) {
    redirect(`/people?err=${encodeURIComponent('Email ini sudah terdaftar di workspace lain')}`);
  }
  const role = text(formData, 'role') === 'pm' ? 'pm' : 'member';
  const result = await createPerson(
    {
      name,
      email,
      managerId: text(formData, 'managerId'),
      role,
    },
    workspaceId
  );
  revalidateAll();
  revalidatePath('/people');
  if (!result.ok) {
    redirect(`/people?err=${encodeURIComponent(result.error)}`);
  }
  let inviteStatus: 'sent' | 'failed' | 'skipped' = 'skipped';
  if (env.brevoKey) {
    const base = env.siteUrl.replace(/\/$/, '');
    const inviteUrl = `${base}/invite/${signInviteToken(result.id)}`;
    const sent = await sendMail({
      to: email,
      subject: 'Undangan memakai Louis',
      body: [
        `Halo ${name || email},`,
        '',
        `${session.name} mengundang kamu ke tim di Louis.`,
        `Buka tautan undangan ini: ${inviteUrl}`,
        'Masuk dengan Google atau daftar memakai alamat email yang menerima undangan ini.',
        'Setelah masuk, tugas Anda ada di halaman Tugas saya.',
        '',
        '— Louis',
      ].join('\n'),
    });
    inviteStatus = sent.delivered ? 'sent' : 'failed';
  }
  await setInviteStatus(result.id, inviteStatus, workspaceId);
  redirect('/people?saved=created');
}

export async function updatePersonAction(formData: FormData): Promise<void> {
  const session = await requirePmOrRedirect(
    `/people?err=${encodeURIComponent('Masuk sebagai PM untuk mengubah data anggota')}`
  );
  const personId = text(formData, 'personId');
  const email = text(formData, 'email').trim().toLowerCase();
  const all = await getDb();
  if (
    all.people.some(
      (p) => p.id !== personId && p.email.trim().toLowerCase() === email
    )
  ) {
    redirect(`/people?err=${encodeURIComponent('Email ini sudah dipakai anggota lain')}`);
  }
  const role = text(formData, 'role') === 'pm' ? 'pm' : 'member';
  const result = await updatePerson(
    personId,
    {
      name: text(formData, 'name'),
      email,
      managerId: text(formData, 'managerId'),
      role,
    },
    workspaceOf(session)
  );
  revalidateAll();
  revalidatePath('/people');
  if (!result.ok) {
    redirect(`/people?err=${encodeURIComponent(result.error)}`);
  }
  redirect('/people?saved=updated');
}

export async function setPersonActiveAction(formData: FormData): Promise<void> {
  const session = await requirePmOrRedirect(
    `/people?err=${encodeURIComponent('Masuk sebagai PM untuk mengubah status anggota')}`
  );
  const personId = text(formData, 'personId');
  const active = text(formData, 'active') === 'true';
  const result = await setPersonActive(personId, active, workspaceOf(session));
  revalidateAll();
  revalidatePath('/people');
  if (!result.ok) {
    redirect(`/people?err=${encodeURIComponent(result.error)}`);
  }
  redirect(active ? '/people?saved=activated' : '/people?saved=deactivated');
}

export async function loginAction(formData: FormData): Promise<void> {
  const next = safeNextPath(text(formData, 'next'));
  if (!isAuthEnabled()) {
    redirect('/login?err=notconfigured');
  }

  const email = text(formData, 'email').trim();
  const password = text(formData, 'password');
  if (!email || !password) {
    redirect(
      `/login?err=missing&email=${encodeURIComponent(email)}&next=${encodeURIComponent(next)}`
    );
  }

  const supabase = await createServerAuthClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    redirect(
      `/login?err=${encodeURIComponent(translateAuthError(error.message))}&email=${encodeURIComponent(email)}&next=${encodeURIComponent(next)}`
    );
  }

  const session = await getSession();
  if (!session) {
    await supabase.auth.signOut();
    redirect(`/login?err=inactive&email=${encodeURIComponent(email)}`);
  }

  revalidateAll();
  if (!session.workspaceId) {
    redirect('/onboarding');
  }
  if (session.role === 'member' && next === '/') {
    redirect('/tasks/mine');
  }
  redirect(next);
}

export async function googleLoginAction(formData: FormData): Promise<void> {
  const next = safeNextPath(text(formData, 'next'));
  if (!isAuthEnabled()) {
    redirect('/login?err=notconfigured');
  }

  const origin = resolveAuthOrigin(env.siteUrl);
  const supabase = await createServerAuthClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error || !data.url) {
    redirect('/login?err=google');
  }
  redirect(data.url);
}

export async function registerAction(formData: FormData): Promise<void> {
  const next = safeNextPath(text(formData, 'next'));
  if (!isAuthEnabled()) {
    redirect('/register?err=notconfigured');
  }

  const name = text(formData, 'name').trim();
  const email = text(formData, 'email').trim();
  const password = text(formData, 'password');

  if (!name || !email || !password) {
    redirect(
      `/register?err=missing&name=${encodeURIComponent(name)}&email=${encodeURIComponent(email)}`
    );
  }
  if (password.length < 6) {
    redirect(
      `/register?err=short_password&name=${encodeURIComponent(name)}&email=${encodeURIComponent(email)}`
    );
  }

  const origin = resolveAuthOrigin(env.siteUrl);
  const supabase = await createServerAuthClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    redirect(
      `/register?err=${encodeURIComponent(translateAuthError(error.message))}&name=${encodeURIComponent(name)}&email=${encodeURIComponent(email)}`
    );
  }

  revalidateAll();
  if (data.session) {
    redirect('/onboarding');
  }
  redirect(`/login?msg=registered&email=${encodeURIComponent(email)}`);
}

export async function logoutAction(): Promise<void> {
  if (isAuthEnabled()) {
    const supabase = await createServerAuthClient();
    await supabase.auth.signOut();
  }
  revalidateAll();
  redirect('/login?msg=signedout');
}

export async function createOnlineMeetingAction(formData: FormData): Promise<void> {
  const session = await requirePmOrRedirect(
    `/meetings/online?err=${encodeURIComponent('Masuk sebagai PM untuk membuat rapat online')}`
  );
  const attendeeIds = formData
    .getAll('attendees')
    .filter((value): value is string => typeof value === 'string');

  const workspaceId = workspaceOf(session);
  const result = await createOnlineMeeting(
    {
      title: text(formData, 'title'),
      date: text(formData, 'date'),
      startTime: text(formData, 'startTime'),
      durationMinutes: Number(text(formData, 'durationMinutes') || '60'),
      attendeeIds,
    },
    workspaceId
  );
  if (!result.ok) {
    redirect(`/meetings/online?err=${encodeURIComponent(result.error)}`);
  }

  const db = await getDb(workspaceId);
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
  const session = await requirePmOrRedirect(
    `/meetings/${meetingId}?err=${encodeURIComponent('Masuk sebagai PM untuk menyimpan transkrip')}`
  );
  const result = await attachTranscript(
    meetingId,
    text(formData, 'transcript'),
    workspaceOf(session)
  );
  revalidateAll();
  revalidatePath(`/meetings/${meetingId}`);
  if (!result.ok) {
    redirect(`/meetings/${meetingId}?err=${encodeURIComponent(result.error)}`);
  }
  redirect(`/meetings/${meetingId}?saved=transcript`);
}

export async function saveMeetingNotesAction(formData: FormData): Promise<void> {
  const meetingId = text(formData, 'meetingId');
  const session = await getSession();
  const back = `/meetings/${meetingId}/catat`;
  if (!session) redirect(`/login?next=${encodeURIComponent(back)}`);
  if (!session.workspaceId) redirect('/onboarding');
  if (!session.active) redirect(`/login?next=${encodeURIComponent(back)}`);

  const result = await saveMeetingNotes(
    meetingId,
    text(formData, 'transcript'),
    workspaceOf(session)
  );
  revalidateAll();
  revalidatePath(`/meetings/${meetingId}`);
  revalidatePath(back);
  if (!result.ok) {
    redirect(`${back}?err=${encodeURIComponent(result.error)}`);
  }
  if (session.role === 'pm') {
    redirect(`/meetings/${meetingId}?saved=notes`);
  }
  redirect(`${back}?saved=1`);
}

export async function createWorkspaceAction(formData: FormData): Promise<void> {
  if (!isAuthEnabled()) redirect('/');
  const session = await getSession();
  if (!session?.email) redirect('/login?next=/onboarding');
  if (session.workspaceId) redirect(session.role === 'pm' ? '/' : '/tasks/mine');

  const result = await createWorkspaceForEmail({
    email: session.email,
    name: text(formData, 'name') || session.name,
    workspaceName: text(formData, 'workspaceName'),
  });
  if (!result.ok) {
    redirect(`/onboarding?err=${encodeURIComponent(result.error)}`);
  }
  revalidateAll();
  revalidatePath('/onboarding');
  redirect('/');
}

export async function forgotPasswordAction(formData: FormData): Promise<void> {
  if (!isAuthEnabled()) redirect('/login?err=notconfigured');
  const email = text(formData, 'email').trim().toLowerCase();
  if (!email) redirect('/forgot-password?err=missing');
  const origin = resolveAuthOrigin(env.siteUrl);
  try {
    const supabase = await createServerAuthClient();
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent('/reset-password')}`,
    });
  } catch (error) {
    console.error('[auth] gagal meminta reset:', error);
  }
  redirect('/login?msg=reset-sent');
}

export async function updatePasswordAction(formData: FormData): Promise<void> {
  if (!isAuthEnabled()) redirect('/login?err=notconfigured');
  const session = await getSession();
  if (!session?.email) redirect('/login?err=reset-expired');
  const password = text(formData, 'password');
  const confirm = text(formData, 'confirm');
  if (password.length < 6) redirect('/reset-password?err=short-password');
  if (password !== confirm) redirect('/reset-password?err=mismatch');
  let failed = '';
  try {
    const supabase = await createServerAuthClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) failed = translateAuthError(error.message);
  } catch {
    failed = 'Tidak dapat menghubungi layanan autentikasi.';
  }
  if (failed) redirect(`/reset-password?err=${encodeURIComponent(failed)}`);
  revalidateAll();
  if (!session.workspaceId) redirect('/onboarding');
  redirect(session.role === 'member' ? '/tasks/mine' : '/');
}

export async function renameWorkspaceAction(formData: FormData): Promise<void> {
  const session = await requirePmOrRedirect('/settings?err=forbidden');
  const result = await renameWorkspace(
    workspaceOf(session),
    text(formData, 'workspaceName')
  );
  revalidateAll();
  revalidatePath('/settings');
  if (!result.ok) redirect(`/settings?err=${encodeURIComponent(result.error)}`);
  redirect('/settings?saved=renamed');
}

export async function deleteWorkspaceAction(formData: FormData): Promise<void> {
  const session = await requirePmOrRedirect('/settings?err=forbidden');
  if (text(formData, 'confirm') !== 'HAPUS') {
    redirect(`/settings?err=${encodeURIComponent('Ketik HAPUS untuk menghapus workspace')}`);
  }
  const result = await deleteWorkspace(workspaceOf(session));
  if (!result.ok) redirect(`/settings?err=${encodeURIComponent(result.error)}`);
  revalidateAll();
  redirect('/onboarding');
}
