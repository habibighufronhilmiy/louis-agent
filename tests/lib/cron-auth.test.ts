import { describe, expect, it } from 'vitest';
import { authorizeCron } from '@/lib/cron-auth';

function headers(values: Record<string, string> = {}): Headers {
  return new Headers(values);
}

describe('cron authorization', () => {
  it('allows requests outside production when no secret is configured', () => {
    expect(authorizeCron(headers(), { secret: '', isProduction: false })).toEqual({ ok: true });
  });

  it('refuses production when no secret is configured', () => {
    const result = authorizeCron(headers(), { secret: '', isProduction: true });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.status).toBe(500);
  });

  it('accepts the Vercel Authorization bearer header', () => {
    const result = authorizeCron(headers({ authorization: 'Bearer s3cret' }), {
      secret: 's3cret',
      isProduction: true,
    });
    expect(result.ok).toBe(true);
  });

  it('still accepts the legacy x-cron-secret header', () => {
    const result = authorizeCron(headers({ 'x-cron-secret': 's3cret' }), {
      secret: 's3cret',
      isProduction: true,
    });
    expect(result.ok).toBe(true);
  });

  it('rejects wrong or missing secrets', () => {
    for (const h of [
      headers(),
      headers({ authorization: 'Bearer salah' }),
      headers({ authorization: 'Bearer s3cret-lebih-panjang' }),
      headers({ 'x-cron-secret': 'salah' }),
    ]) {
      const result = authorizeCron(h, { secret: 's3cret', isProduction: true });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.status).toBe(401);
    }
  });
});
