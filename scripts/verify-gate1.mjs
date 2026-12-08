// Verifikasi manual gerbang 1. Jalankan dengan server hidup dan data demo segar
// (npm run seed, restart server) lalu: node scripts/verify-gate1.mjs
import { chromium } from 'playwright';

const base = process.env.SMOKE_BASE_URL || 'http://localhost:3000';
const meeting = `${base}/meetings/m_03`;
const browser = await chromium.launch();

async function extract(page) {
  await page.goto(meeting, { waitUntil: 'networkidle' });
  const runButton = page.getByRole('button', { name: 'Jalankan Louis' });
  if (await runButton.count()) {
    await runButton.click();
    await page.getByText('Gerbang 1').first().waitFor({ timeout: 90_000 });
  }
  const confirms = page.locator('input[name^="confirm_"]');
  const count = await confirms.count();
  if (!count) throw new Error('tidak ada usulan keyakinan rendah; jalankan npm run seed dulu');
  return confirms;
}

// 1. Klien menahan submit dan suntingan tidak hilang.
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  await extract(page);
  await page.locator('input[name^="title_"]').first().fill('Judul suntingan');
  await page.getByRole('button', { name: 'Setujui & aktifkan' }).click();
  await page.waitForTimeout(1200);

  const error = page.locator('p[role="alert"]', { hasText: 'periksa' });
  const kept = await page.locator('input[name^="title_"]').first().inputValue();
  if (!(await error.isVisible())) throw new Error('submit tidak ditahan di klien');
  if (kept !== 'Judul suntingan') throw new Error('suntingan hilang setelah ditahan');
  console.log('ok: klien menahan submit, suntingan tetap');
  await page.screenshot({ path: 'gate1-blocked.png', fullPage: true });
  await page.close();
}

// 2. Server tetap menolak walau penjaga klien dilewati (JS mati).
{
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(meeting, { waitUntil: 'domcontentloaded' });
  if (!(await page.locator('input[name^="confirm_"]').count())) {
    throw new Error('tidak ada usulan keyakinan rendah');
  }
  await page.getByRole('button', { name: 'Setujui & aktifkan' }).click();
  await page.waitForLoadState('networkidle');
  if (!page.url().includes('err=')) throw new Error('server tidak menolak');
  if (!(await page.locator('body').innerText()).includes('periksa')) {
    throw new Error('pesan galat tidak tampil');
  }
  console.log('ok: server menolak dan menampilkan pesan');
  await page.close();
}

// 3. Keadaan memuat terlihat, lalu form tersimpan setelah dicentang.
{
  const page = await browser.newPage();
  const confirms = await extract(page);
  await page.route('**/*', async (route) => {
    if (route.request().method() === 'POST') await new Promise((r) => setTimeout(r, 2500));
    await route.continue();
  });
  for (let i = 0; i < (await confirms.count()); i += 1) await confirms.nth(i).check();

  const button = page.getByRole('button', { name: /Setujui & aktifkan|Mengaktifkan/ });
  await button.click();
  await page.waitForTimeout(600);
  if ((await button.innerText()).trim() !== 'Mengaktifkan…') {
    throw new Error('teks pending tidak muncul');
  }
  if (!(await button.isDisabled())) throw new Error('tombol tidak nonaktif saat memproses');
  console.log('ok: keadaan memuat terlihat');

  await page.getByText('Tugas aktif.').waitFor({ timeout: 60_000 });
  console.log('ok: tersimpan setelah dicentang');
  await page.screenshot({ path: 'gate1-saved.png', fullPage: true });
  await page.close();
}

await browser.close();