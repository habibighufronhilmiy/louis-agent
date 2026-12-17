import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseFrom } from '@/lib/email';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function loadMail() {
  vi.resetModules();
  return import('@/lib/email');
}

describe('parseFrom', () => {
  it('parses name and email', () => {
    expect(parseFrom('Louis <louis@example.com>')).toEqual({
      name: 'Louis',
      email: 'louis@example.com',
    });
  });

  it('falls back to plain address and default name', () => {
    expect(parseFrom('louis@example.com')).toEqual({ name: 'Louis', email: 'louis@example.com' });
  });
});

describe('sendMail', () => {
  it('returns a reason when the Brevo key is empty', async () => {
    vi.stubEnv('BREVO_API_KEY', '');
    const { sendMail } = await loadMail();
    expect(await sendMail({ to: 'a@b.test', subject: 's', body: 'b' })).toEqual({
      delivered: false,
      reason: 'BREVO_API_KEY kosong',
    });
  });

  it('posts the transactional payload to Brevo', async () => {
    vi.stubEnv('BREVO_API_KEY', 'xkeysib-test');
    vi.stubEnv('BREVO_FROM', 'Louis <louis@studio.test>');
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    const { sendMail } = await loadMail();

    const result = await sendMail({ to: 'rani@studio.test', subject: 'Pengingat', body: 'Isi' });
    expect(result).toEqual({ delivered: true, reason: 'terkirim' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect((init.headers as Record<string, string>)['api-key']).toBe('xkeysib-test');
    expect(JSON.parse(String(init.body))).toEqual({
      sender: { name: 'Louis', email: 'louis@studio.test' },
      to: [{ email: 'rani@studio.test' }],
      subject: 'Pengingat',
      textContent: 'Isi',
    });
  });

  it('reports Brevo HTTP errors and network failures', async () => {
    vi.stubEnv('BREVO_API_KEY', 'xkeysib-test');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{"message":"unauthorized"}', { status: 401 }))
    );
    const { sendMail } = await loadMail();
    expect(await sendMail({ to: 'a@b.test', subject: 's', body: 'b' })).toEqual({
      delivered: false,
      reason: 'brevo 401',
    });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    expect(await sendMail({ to: 'a@b.test', subject: 's', body: 'b' })).toEqual({
      delivered: false,
      reason: 'offline',
    });
  });
});
