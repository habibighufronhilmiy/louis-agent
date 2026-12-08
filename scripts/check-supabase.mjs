import { createClient } from '@supabase/supabase-js';

const rawUrl = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Dashboard menampilkan dua URL; yang benar adalah Project URL tanpa /rest/v1.
const url = (rawUrl ?? '').replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');

if (!url || !key) {
  console.error('GAGAL: SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY kosong di .env.local.');
  console.error('Jalankan: node --env-file=.env.local scripts/check-supabase.mjs');
  process.exit(1);
}
if (url !== rawUrl) {
  console.log(`catatan: SUPABASE_URL dirapikan dari ${rawUrl}`);
}

const looksLikePublishable = key.startsWith('sb_publishable_') || key.startsWith('anon');
const looksLikeSecret =
  key.startsWith('sb_secret_') || key.startsWith('service_role') || key.length > 100;

if (looksLikePublishable || !looksLikeSecret) {
  console.error('GAGAL: kunci ini bukan kunci rahasia.');
  console.error('Pakai "secret key" (sb_secret_...) atau JWT service_role, bukan publishable/anon.');
  process.exit(1);
}

const client = createClient(url, key, { auth: { persistSession: false } });
const tables = ['people', 'meetings', 'tasks', 'events', 'approvals'];
let failed = 0;

console.log(`Proyek: ${url}`);

for (const table of tables) {
  const { count, error } = await client
    .from(table)
    .select('*', { count: 'exact', head: true });

  if (error) {
    failed += 1;
    console.log(`GAGAL  ${table.padEnd(10)} ${error.message}`);
    continue;
  }
  console.log(`ok     ${table.padEnd(10)} ${count} baris`);
}

const { data, error } = await client
  .from('approvals')
  .select('task_id, kind')
  .eq('status', 'pending');

if (!error && data) {
  const seen = new Set();
  const duplicates = data.filter((row) => {
    const key = `${row.task_id}:${row.kind}`;
    if (seen.has(key)) return true;
    seen.add(key);
    return false;
  });
  if (duplicates.length > 0) {
    console.log('catatan: ada usulan pending ganda untuk tugas yang sama; cek indeks approvals_pending_unique.');
  }
}

if (failed > 0) {
  console.error(`\n${failed} tabel bermasalah. Jalankan supabase/migrations/0001_init.sql dulu.`);
  process.exit(1);
}

console.log('\nSkema terbaca. Kalau people masih 0, buka aplikasi sekali untuk menanam seed demo.');
