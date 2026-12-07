import { timingSafeEqual } from 'node:crypto';

export type CronAuthResult =
  | { ok: true }
  | { ok: false; status: 401 | 500; message: string };

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/**
 * Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`. Keep the custom
 * header for manual calls. Without a secret, production must fail closed.
 */
export function authorizeCron(
  headers: Headers,
  options: { secret: string; isProduction: boolean }
): CronAuthResult {
  if (!options.secret) {
    return options.isProduction
      ? { ok: false, status: 500, message: 'CRON_SECRET belum diatur' }
      : { ok: true };
  }

  const candidates: string[] = [];
  const authorization = headers.get('authorization');
  const bearer = authorization?.match(/^Bearer\s+(.+)$/i);
  if (bearer) candidates.push(bearer[1].trim());

  const legacy = headers.get('x-cron-secret');
  if (legacy) candidates.push(legacy.trim());

  if (!candidates.some((value) => safeEqual(value, options.secret))) {
    return { ok: false, status: 401, message: 'unauthorized' };
  }

  return { ok: true };
}
