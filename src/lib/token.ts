import { createHmac, timingSafeEqual } from 'node:crypto';

const secret = () => process.env.TOKEN_SECRET || 'dev-only-secret';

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
