import { describe, expect, it } from 'vitest';
import { isPmSession } from '@/features/auth/guard';
import type { SessionUser } from '@/lib/session';

const basePm: SessionUser = {
  id: 'p_dinda',
  name: 'Dinda Pratiwi',
  email: 'dinda@studio.test',
  role: 'pm',
  active: true,
  isDemo: false,
  workspaceId: 'w_demo',
};

describe('guard tampilan aksi tulis PM (R3)', () => {
  it('mengizinkan PM aktif termasuk mode demo', () => {
    expect(isPmSession(basePm)).toBe(true);
    expect(isPmSession({ ...basePm, isDemo: true })).toBe(true);
  });

  it('menolak anggota, PM nonaktif, dan tamu tanpa sesi', () => {
    expect(isPmSession({ ...basePm, role: 'member' })).toBe(false);
    expect(isPmSession({ ...basePm, active: false })).toBe(false);
    expect(isPmSession(null)).toBe(false);
    expect(isPmSession(undefined)).toBe(false);
  });
});
