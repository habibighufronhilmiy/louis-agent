import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { roleForEmail, type Role } from './auth-rules';
import { getDb } from './db';
import { env } from './env';
import { currentUser } from './session';
import type { Person } from './types';

export function authConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

/** Cookie sesi hanya bisa ditulis di server action/route handler; di RSC diabaikan. */
export async function createAuthClient() {
  const cookieStore = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Component tidak boleh menulis cookie; proxy yang menyegarkan sesi.
        }
      },
    },
  });
}

export type Viewer = {
  authEnabled: boolean;
  email: string | null;
  name: string;
  role: Role;
  person: Person | null;
};

/**
 * Tanpa kunci Supabase Auth, aplikasi berjalan dalam mode demo terbuka
 * (perilaku lama). Begitu kunci terpasang, penulisan wajib login PM.
 */
export async function getViewer(): Promise<Viewer> {
  if (!authConfigured()) {
    return {
      authEnabled: false,
      email: currentUser.email,
      name: currentUser.name,
      role: 'pm',
      person: null,
    };
  }

  try {
    const supabase = await createAuthClient();
    const { data } = await supabase.auth.getUser();
    const email = data.user?.email ?? null;
    if (!email) {
      return { authEnabled: true, email: null, name: '', role: null, person: null };
    }
    const db = await getDb();
    const { role, person } = roleForEmail(db.people, email, env.demoPmEmail);
    return {
      authEnabled: true,
      email,
      name: person?.name ?? email.split('@')[0] ?? email,
      role,
      person,
    };
  } catch (error) {
    console.error('[auth] gagal membaca sesi:', error);
    return { authEnabled: true, email: null, name: '', role: null, person: null };
  }
}

export async function requirePm(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer.authEnabled) return viewer;
  if (viewer.role !== 'pm') redirect('/login?err=forbidden');
  return viewer;
}

export function canWrite(viewer: Viewer): boolean {
  return viewer.role === 'pm';
}
