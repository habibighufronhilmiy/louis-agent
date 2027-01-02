import { redirect } from 'next/navigation';
import { getSession, type SessionUser } from '@/lib/session';

/**
 * Halaman pengelola wajib login dan punya workspace. Akun baru yang belum
 * terdaftar di tim mana pun diarahkan ke /onboarding untuk membuat workspace.
 */
export async function requirePageSession(next: string): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  if (!session.workspaceId) {
    redirect('/onboarding');
  }
  return session;
}

/** Halaman manajemen hanya untuk PM/admin workspace; anggota ke Tugas Saya. */
export async function requirePagePm(next: string): Promise<SessionUser> {
  const session = await requirePageSession(next);
  if (session.role !== 'pm') {
    redirect('/tasks/mine');
  }
  return session;
}
