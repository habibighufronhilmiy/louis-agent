import { describe, expect, it } from 'vitest';
import { signTaskToken, verifyTaskToken } from '@/lib/token';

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
