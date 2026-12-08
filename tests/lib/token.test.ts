import { describe, expect, it } from 'vitest';
import { resolveTokenSecret, signTaskToken, verifyTaskToken } from '@/lib/token';

describe('token tugas', () => {
  it('bolak-balik mengembalikan id yang sama', () => {
    const token = signTaskToken('t_abc123');
    expect(verifyTaskToken(token)).toBe('t_abc123');
  });

  it('menolak token yang diubah', () => {
    const token = signTaskToken('t_abc123');
    expect(verifyTaskToken(`t_abc124${token.slice(token.indexOf('.'))}`)).toBeNull();
    expect(verifyTaskToken('t_abc123.palsu')).toBeNull();
  });

  it('menolak bentuk yang tidak dikenal', () => {
    expect(verifyTaskToken('tanpa-titik')).toBeNull();
    expect(verifyTaskToken('')).toBeNull();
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
