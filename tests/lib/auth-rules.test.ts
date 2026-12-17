import { describe, expect, it } from 'vitest';
import { roleForEmail } from '@/lib/auth-rules';
import { safeNext } from '@/lib/auth/safe-next';
import { defaultSeed } from '@/lib/seed';

const people = defaultSeed().people;

describe('roleForEmail', () => {
  it('gives pm role to an active PM', () => {
    expect(roleForEmail(people, 'dinda@studio.test').role).toBe('pm');
    expect(roleForEmail(people, 'DINDA@studio.test').role).toBe('pm');
  });

  it('gives member role to an active member and null to strangers', () => {
    const member = roleForEmail(people, 'rani@studio.test');
    expect(member.role).toBe('member');
    expect(member.person?.id).toBe('p_rani');
    expect(roleForEmail(people, 'orang@luar.test').role).toBeNull();
    expect(roleForEmail(people, '').role).toBeNull();
  });

  it('ignores deactivated people', () => {
    const paused = people.map((p) =>
      p.id === 'p_rani' ? { ...p, active: false } : p
    );
    expect(roleForEmail(paused, 'rani@studio.test').role).toBeNull();
  });

  it('treats the demo PM email as pm', () => {
    expect(roleForEmail(people, 'juri@louis.test', 'juri@louis.test').role).toBe('pm');
    expect(roleForEmail(people, 'juri@louis.test', 'lain@louis.test').role).toBeNull();
  });
});

describe('safeNext', () => {
  it('keeps internal paths only', () => {
    expect(safeNext('/approvals')).toBe('/approvals');
    expect(safeNext(null)).toBe('/');
    expect(safeNext('https://evil.test')).toBe('/');
    expect(safeNext('//evil.test')).toBe('/');
    expect(safeNext('/\\evil.test')).toBe('/');
  });
});
