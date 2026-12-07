import { env } from './env';

export type MailResult = { delivered: boolean; reason: string };

/**
 * Email hanya kanal notifikasi. Sumber kebenaran tetap inbox aplikasi,
 * jadi demo tidak bergantung pada deliverability.
 */
export async function sendMail(input: {
  to: string;
  subject: string;
  body: string;
}): Promise<MailResult> {
  if (!env.resendKey) return { delivered: false, reason: 'RESEND_API_KEY kosong' };

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.resendFrom,
        to: input.to,
        subject: input.subject,
        text: input.body,
      }),
    });
    return res.ok
      ? { delivered: true, reason: 'terkirim' }
      : { delivered: false, reason: `resend ${res.status}` };
  } catch (error) {
    return { delivered: false, reason: error instanceof Error ? error.message : 'gagal' };
  }
}
