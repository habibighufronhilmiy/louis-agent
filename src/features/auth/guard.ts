import type { SessionUser } from '@/lib/session';

export function isPmSession(session: SessionUser | null | undefined): boolean {
  return Boolean(session && session.active && session.role === 'pm');
}
