import { getDb } from '@/lib/db';
import { DEFAULT_WORKSPACE_ID, workspaceIdOf } from '@/lib/tenancy';
import type { Person, PersonRole } from '@/lib/types';

/** Pengguna demo saat auth belum dikonfigurasi. */
export const currentUser = {
  name: 'Dinda Pratiwi',
  email: 'dinda@studio.test',
};

export type SessionUser = {
  id: string | null;
  name: string;
  email: string;
  role: PersonRole;
  active: boolean;
  isDemo: boolean;
  workspaceId: string | null;
};

export function resolveSessionPerson(
  email: string | null | undefined,
  people: Person[],
  fallbackName?: string
): SessionUser | null {
  const normalized = email?.trim().toLowerCase() ?? '';
  if (!normalized) return null;

  const person = people.find((p) => p.email.trim().toLowerCase() === normalized);
  if (person) {
    if (!person.active) return null;
    return {
      id: person.id,
      name: person.name,
      email: person.email,
      role: person.role,
      active: person.active,
      isDemo: false,
      workspaceId: workspaceIdOf(person),
    };
  }

  return {
    id: null,
    name: fallbackName?.trim() || normalized.split('@')[0],
    email: normalized,
    role: 'member',
    active: true,
    isDemo: false,
    workspaceId: null,
  };
}

export async function getSession(): Promise<SessionUser | null> {
  const { createServerAuthClient, isAuthEnabled } = await import('@/lib/supabase/auth');
  if (!isAuthEnabled()) {
    return {
      id: 'p_dinda',
      name: currentUser.name,
      email: currentUser.email,
      role: 'pm',
      active: true,
      isDemo: true,
      workspaceId: DEFAULT_WORKSPACE_ID,
    };
  }

  const supabase = await createServerAuthClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) return null;

  const db = await getDb();
  const fullName =
    typeof data.user.user_metadata?.full_name === 'string'
      ? data.user.user_metadata.full_name
      : undefined;

  return resolveSessionPerson(data.user.email, db.people, fullName);
}

/**
 * Mengizinkan aksi tulis hanya untuk PM aktif.
 * Saat NEXT_PUBLIC_SUPABASE_ANON_KEY kosong, mode demo terbuka mengembalikan PM demo.
 */
export async function requirePm(): Promise<SessionUser> {
  const session = await getSession();
  if (!session || !session.active || session.role !== 'pm') {
    throw new Error('Masuk sebagai PM untuk melakukan aksi ini');
  }
  return session;
}
