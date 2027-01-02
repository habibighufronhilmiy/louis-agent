import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockEnv = {
  brevoKey: '',
  brevoFrom: 'Louis <louis@example.com>',
};

vi.mock('@/lib/env', () => ({
  env: mockEnv,
}));

const { sendMail } = await import('@/lib/email');

describe('sendMail (Brevo)', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    mockEnv.brevoKey = '';
    mockEnv.brevoFrom = 'Louis <louis@example.com>';
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns queued reason without calling fetch when BREVO_API_KEY is empty', async () => {
    const result = await sendMail({
      to: 'bagas@studio.test',
      subject: 'Pengingat',
      body: 'Halo Bagas',
    });

    expect(result).toEqual({ delivered: false, reason: 'BREVO_API_KEY kosong' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts Brevo v3 payload with api-key header and parsed sender', async () => {
    mockEnv.brevoKey = 'xkeysib_test_123';
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ messageId: '<1@brevo>' }), { status: 201 }));

    const result = await sendMail({
      to: 'bagas@studio.test',
      subject: 'Pengingat: Kirim aset',
      body: 'Isi pesan',
    });

    expect(result).toEqual({ delivered: true, reason: 'terkirim' });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({
      'api-key': 'xkeysib_test_123',
      'Content-Type': 'application/json',
      Accept: 'application/json',
    });
    expect(JSON.parse(String(init?.body))).toEqual({
      sender: { name: 'Louis', email: 'louis@example.com' },
      to: [{ email: 'bagas@studio.test' }],
      subject: 'Pengingat: Kirim aset',
      textContent: 'Isi pesan',
    });
  });

  it('supports email-only BREVO_FROM without display name', async () => {
    mockEnv.brevoKey = 'xkeysib_test_123';
    mockEnv.brevoFrom = 'noreply@louis.test';
    fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));

    await sendMail({
      to: 'rani@studio.test',
      subject: 'Tes',
      body: 'Isi',
    });

    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(String(init?.body)).sender).toEqual({ email: 'noreply@louis.test' });
  });

  it('returns brevo status code when API responds with non-2xx', async () => {
    mockEnv.brevoKey = 'xkeysib_test_123';
    fetchMock.mockResolvedValue(new Response('bad request', { status: 400 }));

    const result = await sendMail({
      to: 'bagas@studio.test',
      subject: 'Pengingat',
      body: 'Isi',
    });

    expect(result).toEqual({ delivered: false, reason: 'brevo 400' });
  });

  it('returns error message when fetch rejects', async () => {
    mockEnv.brevoKey = 'xkeysib_test_123';
    fetchMock.mockRejectedValue(new Error('network down'));

    const result = await sendMail({
      to: 'bagas@studio.test',
      subject: 'Pengingat',
      body: 'Isi',
    });

    expect(result).toEqual({ delivered: false, reason: 'network down' });
  });
});

