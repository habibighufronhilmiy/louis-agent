import { createHmac, timingSafeEqual } from 'node:crypto';

const DEV_SECRET = 'dev-only-secret';
const PLACEHOLDER_SECRETS = new Set([DEV_SECRET, 'ganti-di-produksi']);

/**
 * Tautan bertoken hanya aman dengan secret sungguhan di produksi. Tolak nilai
 * kosong atau placeholder di awal, jangan diam-diam menandatangani dengan
 * default yang bisa dipalsukan.
 */
export function resolveTokenSecret(
  value: string | undefined,
  nodeEnv: string | undefined
): string {
  const secret = value?.trim() ?? '';
  if (nodeEnv === 'production' && (!secret || PLACEHOLDER_SECRETS.has(secret))) {
    throw new Error('TOKEN_SECRET wajib diisi dengan nilai rahasia saat produksi');
  }
  return secret || DEV_SECRET;
}

const secret = () => resolveTokenSecret(process.env.TOKEN_SECRET, process.env.NODE_ENV);

function sign(taskId: string): string {
  return createHmac('sha256', secret()).update(taskId).digest('base64url').slice(0, 32);
}

/** Tautan bertoken menggantikan parsing balasan email. Satu tugas, satu token. */
export function signTaskToken(taskId: string): string {
  return `${taskId}.${sign(taskId)}`;
}

export function verifyTaskToken(token: string): string | null {
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return null;
  const taskId = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(sign(taskId));
  if (given.length !== expected.length) return null;
  return timingSafeEqual(given, expected) ? taskId : null;
}
