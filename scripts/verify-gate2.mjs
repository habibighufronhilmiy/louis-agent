// Verifikasi manual gerbang 2: kutipan sumber tampil, dan banner hasil
// keputusan menyebut keadaan sebenarnya.
// Butuh server hidup dan data demo segar (node scripts/seed.mjs + restart).
import { chromium } from 'playwright';

const base = process.env.SMOKE_BASE_URL || 'http://localhost:3000';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });

const banner = () => page.locator('p[role="status"]').innerText();

async function decide(scope, name, expected) {
  const button = scope.getByRole('button', { name });
  await Promise.all([
    page.waitForURL(new RegExp(expected), { timeout: 30_000 }),
    button.click(),
  ]);
  await page.waitForLoadState('domcontentloaded');
  const text = (await banner()).trim();
  console.log(`  ${expected}: "${text}"`);
  return text;
}

await page.goto(`${base}/approvals`, { waitUntil: 'networkidle' });

const runButton = page.getByRole('button', { name: 'Jalankan penjadwal' });
if (await runButton.count()) {
  await page.getByLabel('Abaikan jam kerja').check();
  await runButton.click();
  await page.waitForLoadState('networkidle');
}

const forms = page.locator('form:has(input[name="approvalId"])');
const pending = await forms.count();
console.log(`usulan pending: ${pending}`);
if (!pending) throw new Error('tidak ada usulan gate 2; jalankan seed lalu penjadwal');

const first = forms.first();
const quote = first.locator('blockquote');
if (!(await quote.count())) throw new Error('kutipan sumber tidak tampil di gerbang 2');
const quoteText = (await quote.first().innerText()).trim();
if (quoteText.length < 20) throw new Error('kutipan terlalu pendek untuk dipercaya');
console.log(`ok: kutipan tampil (${quoteText.length} karakter)`);
await page.screenshot({ path: 'gate2-review.png', fullPage: true });

// Tolak satu: banner harus menyatakan tidak ada email terkirim.
const rejected = await decide(first, 'Tolak', 'rejected=1');
if (!rejected.includes('Tidak ada email')) throw new Error('banner tidak jujur untuk penolakan');
console.log('ok: penolakan dilaporkan tanpa klaim terkirim');

// Setujui satu: tanpa Resend hasilnya "tercatat", bukan "terkirim".
const left = page.locator('form:has(input[name="approvalId"])');
if (await left.count()) {
  const approved = await decide(left.first(), 'Setujui & kirim', '(queued|sent|failed)=1');
  if (approved.includes('email terkirim') && !approved.includes('gagal')) {
    // Hanya sah bila Resend benar-benar aktif. Jangan anggap sukses tanpa bukti.
    console.log('catatan: email dilaporkan terkirim, berarti RESEND_API_KEY aktif');
  }
  if (approved.includes('gagal terkirim')) {
    throw new Error('pengiriman gagal pada data demo; periksa env');
  }
  console.log('ok: hasil persetujuan dilaporkan sesuai keadaan');
}

// Keadaan banner dibaca dari URL, bukan dari tebakan.
for (const [query, expectedTone] of [
  ['stale=1', 'sudah diproses'],
  ['queued=1', 'belum dikonfigurasi'],
  ['rejected=1', 'Tidak ada email'],
  ['failed=1&reason=resend%20500', 'resend 500'],
]) {
  await page.goto(`${base}/approvals?${query}`, { waitUntil: 'domcontentloaded' });
  const text = (await banner()).trim();
  console.log(`  ?${query}: "${text}"`);
  if (!text.includes(expectedTone)) throw new Error(`banner ?${query} tidak sesuai`);
}
console.log('ok: semua keadaan banner terbaca benar');

await page.screenshot({ path: 'gate2-after.png', fullPage: true });
await browser.close();