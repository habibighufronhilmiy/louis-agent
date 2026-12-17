import { env } from './env';

export type MailResult = { delivered: boolean; reason: string };

function parseSender(from: string): { name?: string; email: string } {
  const match = from.trim().match(/^(.*)<([^>]+)>$/);
  if (!match) return { email: from.trim() };
  const name = match[1].trim();
  const email = match[2].trim();
  return name ? { name, email } : { email };
}

/**
 * Email hanya kanal notifikasi. Sumber kebenaran tetap halaman Persetujuan,
 * jadi demo tidak bergantung pada deliverability.
 */
export async function sendMail(input: {
  to: string;
  subject: string;
  body: string;
}): Promise<MailResult> {
  if (!env.brevoKey) return { delivered: false, reason: 'BREVO_API_KEY kosong' };

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': env.brevoKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: parseSender(env.brevoFrom),
        to: [{ email: input.to }],
        subject: input.subject,
        textContent: input.body,
      }),
    });
    return res.ok
      ? { delivered: true, reason: 'terkirim' }
      : { delivered: false, reason: `brevo ${res.status}` };
  } catch (error) {
    return { delivered: false, reason: error instanceof Error ? error.message : 'gagal' };
  }
}
