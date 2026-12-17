'use server';

import { redirect } from 'next/navigation';
import { authConfigured, createAuthClient } from '@/lib/auth';
import { safeNext } from '@/lib/auth/safe-next';
import { env } from '@/lib/env';

function field(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value : '';
}

function authError(message: string): string {
  const text = message.toLowerCase();
  if (text.includes('invalid login') || text.includes('invalid credentials')) {
    return 'Email atau kata sandi salah.';
  }
  if (text.includes('already registered') || text.includes('already exists')) {
    return 'Email ini sudah terdaftar. Silakan masuk.';
  }
  if (text.includes('password')) return 'Kata sandi minimal 8 karakter.';
  if (text.includes('rate limit') || text.includes('too many')) {
    return 'Terlalu banyak percobaan. Coba lagi beberapa saat lagi.';
  }
  return 'Autentikasi gagal. Coba lagi.';
}

export async function loginAction(formData: FormData): Promise<void> {
  const next = safeNext(field(formData, 'next') || '/');
  if (!authConfigured()) redirect('/login?err=notconfigured');

  const email = field(formData, 'email').trim().toLowerCase();
  const password = field(formData, 'password');
  let failed = '';
  try {
    const supabase = await createAuthClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) failed = authError(error.message);
  } catch {
    failed = 'Tidak dapat menghubungi layanan login.';
  }
  if (failed) {
    redirect(
      `/login?err=${encodeURIComponent(failed)}&email=${encodeURIComponent(email)}&next=${encodeURIComponent(next)}`
    );
  }
  redirect(next);
}

export async function registerAction(formData: FormData): Promise<void> {
  if (!authConfigured()) redirect('/login?err=notconfigured');

  const email = field(formData, 'email').trim().toLowerCase();
  const password = field(formData, 'password');
  const confirm = field(formData, 'confirm');
  let failed = '';
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    failed = 'Email tidak valid.';
  } else if (password.length < 8) {
    failed = 'Kata sandi minimal 8 karakter.';
  } else if (password !== confirm) {
    failed = 'Ulangi kata sandi tidak cocok.';
  }

  let target = '/tasks/mine';
  if (!failed) {
    try {
      const supabase = await createAuthClient();
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) failed = authError(error.message);
      else if (!data.session) target = '/login?msg=registered';
    } catch {
      failed = 'Tidak dapat menghubungi layanan pendaftaran.';
    }
  }

  if (failed) {
    redirect(`/register?err=${encodeURIComponent(failed)}&email=${encodeURIComponent(email)}`);
  }
  redirect(target);
}

export async function googleLoginAction(formData: FormData): Promise<void> {
  const next = safeNext(field(formData, 'next') || '/');
  if (!authConfigured()) redirect('/login?err=notconfigured');

  let url = '';
  try {
    const supabase = await createAuthClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${env.siteUrl.replace(/\/$/, '')}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (!error && data.url) url = data.url;
  } catch {
    url = '';
  }
  if (!url) redirect('/login?err=google');
  redirect(url);
}

export async function logoutAction(): Promise<void> {
  try {
    const supabase = await createAuthClient();
    await supabase.auth.signOut();
  } catch (error) {
    console.error('[auth] gagal keluar:', error);
  }
  redirect('/');
}
