import { createBrowserClient, createServerClient } from '@supabase/ssr';
import { env } from '@/lib/env';

export function isAuthEnabled(): boolean {
  return Boolean(env.supabasePublicUrl && env.supabaseAnonKey);
}

export async function createServerAuthClient() {
  const { cookies } = await import('next/headers');
  const cookieStore = await cookies();
  return createServerClient(env.supabasePublicUrl, env.supabaseAnonKey, {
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
          // Diabaikan saat dipanggil dari Server Component (hanya read-only).
        }
      },
    },
  });
}

export function createBrowserAuthClient() {
  return createBrowserClient(env.supabasePublicUrl, env.supabaseAnonKey);
}
