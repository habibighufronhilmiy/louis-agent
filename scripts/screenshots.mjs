import { createHmac } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const base = process.env.SMOKE_BASE_URL || 'http://localhost:3000';
const outDir = path.join(process.cwd(), 'docs', 'screenshots');

// Token demo: algoritme sama dengan src/lib/token.ts (peran member 'm'), memakai secret pengembangan.
function taskToken(taskId) {
  const secret = process.env.TOKEN_SECRET || 'dev-only-secret';
  const payload = `m.${taskId}`;
  const signature = createHmac('sha256', secret).update(payload).digest('base64url').slice(0, 32);
  return `${payload}.${signature}`;
}

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 2,
});
const page = await desktop.newPage();

await page.goto(`${base}/login`, { waitUntil: 'networkidle' });
if (await page.locator('input[name="email"]').count()) {
  await page.fill('input[name="email"]', process.env.DEMO_PM_EMAIL || 'juri@louis.test');
  await page.fill('input[name="password"]', process.env.DEMO_PM_PASSWORD || 'LouisJuri2026');
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await page.waitForURL(`${base}/`, { timeout: 45_000 });
  console.log('ok login PM');
}

await page.goto(`${base}/`, { waitUntil: 'networkidle' });
await page.screenshot({ path: path.join(outDir, 'dasbor.png') });
console.log('ok dasbor');

await page.goto(`${base}/meetings/m_03`, { waitUntil: 'networkidle' });
const runButton = page.getByRole('button', { name: 'Jalankan Louis' });
if (await runButton.count()) {
  await runButton.click();
  await page.getByText('Gerbang 1').first().waitFor({ timeout: 60_000 });
}
await page.goto(`${base}/meetings/m_03`, { waitUntil: 'networkidle' });
await page.screenshot({ path: path.join(outDir, 'jejak-agen.png'), fullPage: true });
console.log('ok jejak-agen');

await page.goto(`${base}/approvals`, { waitUntil: 'networkidle' });
await page.screenshot({ path: path.join(outDir, 'persetujuan.png'), fullPage: true });
console.log('ok persetujuan');

await page.goto(`${base}/tasks`, { waitUntil: 'networkidle' });
await page.screenshot({ path: path.join(outDir, 'tugas.png') });
console.log('ok tugas');

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
});
const memberPage = await mobile.newPage();
await memberPage.goto(`${base}/t/${taskToken('t_01')}`, { waitUntil: 'networkidle' });
await memberPage.screenshot({ path: path.join(outDir, 'anggota.png'), fullPage: true });
console.log('ok anggota');

await browser.close();
console.log(`Selesai. Berkas ada di ${outDir}`);
