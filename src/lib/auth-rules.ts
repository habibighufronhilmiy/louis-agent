import type { Person } from './types';

export type Role = 'pm' | 'member' | null;

/**
 * Peran ditentukan dari email akun yang sudah diverifikasi Supabase.
 * Email demo PM (env DEMO_PM_EMAIL) selalu dianggap PM untuk akun uji juri.
 */
export function roleForEmail(
  people: Person[],
  email: string | null | undefined,
  demoPmEmail = ''
): { role: Role; person: Person | null } {
  const normalized = (email ?? '').trim().toLowerCase();
  if (!normalized) return { role: null, person: null };

  const person =
    people.find(
      (p) => p.active !== false && p.email.trim().toLowerCase() === normalized
    ) ?? null;

  if (person?.role === 'pm') return { role: 'pm', person };
  if (demoPmEmail && normalized === demoPmEmail.trim().toLowerCase()) {
    return { role: 'pm', person };
  }
  if (person) return { role: 'member', person };
  return { role: null, person: null };
}
