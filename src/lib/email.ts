import { env } from './env';

export type MailResult = { delivered: boolean; reason: string };

/** "Louis <louis@example.com>" -> { name, email }; alamat polos memakai nama "Louis". */
export function parseFrom(value: string): { name: string; email: string } {
  const match = value.trim().match(/^(.*)<([^>]+)>$/);
  if (!match) return { name: 'Louis', email: value.trim() };
  const name = match[1].trim().replace(/^"|"$/g, '') || 'Louis';
  return { name, email: match[2].trim() };
}

/**
 * Email hanya kanal notifikasi. Keputusan tetap tercatat di audit dan inbox
 * aplikasi, jadi demo tidak bergantung pada deliverability.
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
        sender: parseFrom(env.brevoFrom),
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
