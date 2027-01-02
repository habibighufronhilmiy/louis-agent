import { createHmac, timingSafeEqual } from 'node:crypto';

const DEV_SECRET = 'dev-only-secret';
const PLACEHOLDER_SECRETS = new Set([DEV_SECRET, 'ganti-di-produksi']);

export type TokenRole = 'member' | 'view';

export type TaskToken = { taskId: string; role: TokenRole };

const ROLE_CODE: Record<TokenRole, string> = { member: 'm', view: 'v' };
const CODE_ROLE: Record<string, TokenRole> = { m: 'member', v: 'view' };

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

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url').slice(0, 32);
}

/**
 * Satu tugas punya dua tautan: `member` untuk pemilik (bisa mengubah status)
 * dan `view` untuk atasan (hanya membaca). Tidak ada tautan yang bisa dipakai
 * menutup tugas atas nama orang lain.
 */
export function signTaskToken(taskId: string, role: TokenRole = 'member'): string {
  const code = ROLE_CODE[role];
  const payload = `${code}.${taskId}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyTaskToken(token: string): TaskToken | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [code, taskId, signature] = parts;
  const role = CODE_ROLE[code];
  if (!role) return null;

  const given = Buffer.from(signature);
  const expected = Buffer.from(sign(`${code}.${taskId}`));
  if (given.length !== expected.length) return null;
  return timingSafeEqual(given, expected) ? { taskId, role } : null;
}

/** Token undangan anggota: `i.<personId>.<sig>`, terikat ke workspace lewat baris people. */
export function signInviteToken(personId: string): string {
  const payload = `i.${personId}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyInviteToken(token: string): { personId: string } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [code, personId, signature] = parts;
  if (code !== 'i' || !personId) return null;
  const given = Buffer.from(signature);
  const expected = Buffer.from(sign(`i.${personId}`));
  if (given.length !== expected.length) return null;
  return timingSafeEqual(given, expected) ? { personId } : null;
}
