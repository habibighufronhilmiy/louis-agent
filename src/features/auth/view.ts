import type { SessionUser } from '@/lib/session';
import type { Task } from '@/lib/types';

export function resolveAuthOrigin(siteUrl: string): string {
  const fallback = 'http://localhost:3000';
  const raw = siteUrl.trim();
  if (!raw) return fallback;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return fallback;
    return parsed.origin;
  } catch {
    return fallback;
  }
}

export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return '/';
  if (next === '/login' || next.startsWith('/login?') || next === '/register' || next.startsWith('/register?')) {
    return '/';
  }
  return next;
}

const LOGIN_ERRORS: Record<string, string> = {
  forbidden: 'Halaman atau aksi tersebut hanya untuk PM. Masuk dengan akun PM terlebih dahulu.',
  notconfigured:
    'Login belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY untuk mengaktifkan login.',
  oauth: 'Masuk dengan Google gagal atau dibatalkan. Coba lagi.',
  google: 'Login Google belum tersedia di konfigurasi Supabase saat ini. Gunakan email dan kata sandi.',
  missing: 'Isi email dan kata sandi terlebih dahulu.',
  inactive: 'Akun kamu sedang nonaktif. Hubungi PM untuk mengaktifkannya kembali.',
  'reset-expired':
    'Sesi reset kata sandi sudah berakhir. Minta tautan baru dari halaman lupa kata sandi.',
};

const REGISTER_ERRORS: Record<string, string> = {
  notconfigured:
    'Pendaftaran belum aktif karena autentikasi Supabase belum dikonfigurasi.',
  missing: 'Lengkapi nama, email, dan kata sandi terlebih dahulu.',
  short_password: 'Kata sandi minimal 6 karakter.',
};

export function loginErrorMessage(code: string | undefined): string {
  if (!code) return '';
  return LOGIN_ERRORS[code] ?? code;
}

export function registerErrorMessage(code: string | undefined): string {
  if (!code) return '';
  return REGISTER_ERRORS[code] ?? code;
}

export function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email atau kata sandi tidak cocok.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Periksa kotak masuk email kamu terlebih dahulu.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'Email tersebut sudah terdaftar. Silakan langsung masuk.';
  }
  if (lower.includes('password should be at least')) {
    return 'Kata sandi minimal 6 karakter.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  }
  return message;
}

export function filterMyTasks(tasks: Task[], session: SessionUser | null): Task[] {
  if (!session || !session.id) return [];
  return tasks.filter(
    (task) => task.status !== 'draft' && task.status !== 'dropped' && task.ownerId === session.id
  );
}
