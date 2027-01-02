import { describe, expect, it } from 'vitest';
import {
  filterMyTasks,
  loginErrorMessage,
  registerErrorMessage,
  resolveAuthOrigin,
  safeNextPath,
  translateAuthError,
} from '@/features/auth/view';
import type { SessionUser } from '@/lib/session';
import type { Task } from '@/lib/types';

function makeTask(patch: Partial<Task> = {}): Task {
  return {
    id: 't_1',
    meetingId: 'm_1',
    title: 'Kirim revisi copy',
    ownerId: 'p_rani',
    ownerName: 'Rani Kusuma',
    dueDate: '2026-12-25',
    priority: 2,
    quote: 'Saya kirim revisi copy paling lambat Jumat.',
    confidence: 0.9,
    status: 'assigned',
    recurring: false,
    evidence: null,
    reminderCount: 0,
    lastNudgeAt: null,
    escalatedAt: null,
    createdAt: '2026-12-20T09:00:00+07:00',
    updatedAt: '2026-12-20T09:00:00+07:00',
    ...patch,
  };
}

describe('helper tampilan autentikasi (R1)', () => {
  it('menormalkan origin auth hanya dari siteUrl valid', () => {
    expect(resolveAuthOrigin('https://louis-agent.vercel.app/')).toBe(
      'https://louis-agent.vercel.app'
    );
    expect(resolveAuthOrigin('https://louis-agent.vercel.app/extra/path')).toBe(
      'https://louis-agent.vercel.app'
    );
    expect(resolveAuthOrigin('http://localhost:3000')).toBe('http://localhost:3000');
    expect(resolveAuthOrigin('javascript:alert(1)')).toBe('http://localhost:3000');
    expect(resolveAuthOrigin('')).toBe('http://localhost:3000');
  });

  it('menyaring tujuan redirect agar aman dan tidak melingkar', () => {
    expect(safeNextPath('/tasks/mine')).toBe('/tasks/mine');
    expect(safeNextPath('/approvals?queued=1')).toBe('/approvals?queued=1');
    expect(safeNextPath('//evil.example')).toBe('/');
    expect(safeNextPath('https://evil.example')).toBe('/');
    expect(safeNextPath('/login')).toBe('/');
    expect(safeNextPath('/register?err=1')).toBe('/');
    expect(safeNextPath(undefined)).toBe('/');
  });

  it('memetakan kode galat masuk dan daftar ke pesan bahasa Indonesia', () => {
    expect(loginErrorMessage('forbidden')).toContain('hanya untuk PM');
    expect(loginErrorMessage('notconfigured')).toContain('NEXT_PUBLIC_SUPABASE_ANON_KEY');
    expect(loginErrorMessage('inactive')).toContain('nonaktif');
    expect(loginErrorMessage('Pesan kustom')).toBe('Pesan kustom');
    expect(loginErrorMessage(undefined)).toBe('');

    expect(registerErrorMessage('short_password')).toContain('6 karakter');
    expect(registerErrorMessage('missing')).toContain('Lengkapi');
    expect(registerErrorMessage(undefined)).toBe('');
  });

  it('menerjemahkan pesan galat umum Supabase Auth', () => {
    expect(translateAuthError('Invalid login credentials')).toBe(
      'Email atau kata sandi tidak cocok.'
    );
    expect(translateAuthError('Email not confirmed')).toContain('belum dikonfirmasi');
    expect(translateAuthError('User already registered')).toContain('sudah terdaftar');
    expect(translateAuthError('Password should be at least 6 characters')).toContain('6 karakter');
  });

  it('menyaring hanya tugas milik sesi aktif dan mengecualikan draft atau dropped', () => {
    const rani: SessionUser = {
      id: 'p_rani',
      name: 'Rani Kusuma',
      email: 'rani@studio.test',
      role: 'member',
      active: true,
      isDemo: false,
      workspaceId: 'w_demo',
    };
    const tasks = [
      makeTask({ id: 't_open', ownerId: 'p_rani', status: 'assigned' }),
      makeTask({ id: 't_done', ownerId: 'p_rani', status: 'done' }),
      makeTask({ id: 't_draft', ownerId: 'p_rani', status: 'draft' }),
      makeTask({ id: 't_dropped', ownerId: 'p_rani', status: 'dropped' }),
      makeTask({ id: 't_other', ownerId: 'p_bagas', status: 'assigned' }),
    ];

    expect(filterMyTasks(tasks, rani).map((t) => t.id)).toEqual(['t_open', 't_done']);
    expect(filterMyTasks(tasks, null)).toEqual([]);
    expect(filterMyTasks(tasks, { ...rani, id: null })).toEqual([]);
  });
});
