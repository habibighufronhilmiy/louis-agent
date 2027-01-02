import { describe, expect, it } from 'vitest';
import {
  resolveTokenSecret,
  signInviteToken,
  signTaskToken,
  verifyInviteToken,
  verifyTaskToken,
} from '@/lib/token';

describe('token tugas', () => {
  it('tautan pemilik mengembalikan peran member', () => {
    expect(verifyTaskToken(signTaskToken('t_abc123'))).toEqual({
      taskId: 't_abc123',
      role: 'member',
    });
  });

  it('tautan atasan mengembalikan peran view', () => {
    expect(verifyTaskToken(signTaskToken('t_abc123', 'view'))).toEqual({
      taskId: 't_abc123',
      role: 'view',
    });
  });

  it('token member tidak bisa dipakai sebagai view dan sebaliknya', () => {
    const member = signTaskToken('t1', 'member');
    const view = signTaskToken('t1', 'view');
    expect(member).not.toBe(view);
    expect(verifyTaskToken(view)?.role).toBe('view');
    const swapped = `m.${view.split('.').slice(1).join('.')}`;
    expect(verifyTaskToken(swapped)).toBeNull();
  });

  it('menolak token yang diubah', () => {
    const token = signTaskToken('t_abc123');
    expect(verifyTaskToken(`${token.slice(0, -1)}x`)).toBeNull();
    expect(verifyTaskToken('m.t_abc123.palsu')).toBeNull();
  });

  it('menolak bentuk lama dua bagian', () => {
    expect(verifyTaskToken('t_abc123.abcdef')).toBeNull();
    expect(verifyTaskToken('tanpa-titik')).toBeNull();
    expect(verifyTaskToken('')).toBeNull();
  });
});

describe('token undangan anggota', () => {
  it('menandatangani dan memverifikasi personId', () => {
    const token = signInviteToken('p_anggota1');
    expect(token.startsWith('i.p_anggota1.')).toBe(true);
    expect(verifyInviteToken(token)).toEqual({ personId: 'p_anggota1' });
  });

  it('menolak token tugas, token diubah, dan bentuk salah', () => {
    expect(verifyInviteToken(signTaskToken('t_abc'))).toBeNull();
    const token = signInviteToken('p_anggota1');
    const tampered = token.slice(0, -1) + (token.endsWith('a') ? 'b' : 'a');
    expect(verifyInviteToken(tampered)).toBeNull();
    expect(verifyInviteToken('i..')).toBeNull();
    expect(verifyInviteToken('')).toBeNull();
  });
});

describe('secret token di produksi', () => {
  it('menolak secret kosong di produksi', () => {
    expect(() => resolveTokenSecret('', 'production')).toThrow(/TOKEN_SECRET/);
    expect(() => resolveTokenSecret(undefined, 'production')).toThrow(/TOKEN_SECRET/);
  });

  it('menolak nilai placeholder di produksi', () => {
    expect(() => resolveTokenSecret('dev-only-secret', 'production')).toThrow(/TOKEN_SECRET/);
    expect(() => resolveTokenSecret('ganti-di-produksi', 'production')).toThrow(/TOKEN_SECRET/);
  });

  it('menerima secret nyata di produksi', () => {
    expect(resolveTokenSecret('rahasia-produksi-panjang', 'production')).toBe(
      'rahasia-produksi-panjang'
    );
  });

  it('memakai fallback pengembangan di luar produksi', () => {
    expect(resolveTokenSecret('', 'development')).toBe('dev-only-secret');
    expect(resolveTokenSecret(undefined, 'test')).toBe('dev-only-secret');
  });
});
