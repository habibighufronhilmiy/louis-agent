import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

if (!url || !serviceKey) {
  console.error('SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi.');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: people, error: peopleError } = await supabase
  .from('people')
  .select('id, name, email, role, active')
  .limit(20);

if (peopleError) {
  console.error('Gagal membaca kolom role/active di people. Pastikan migrasi 0005_people_role.sql sudah dijalankan.');
  console.error(peopleError.message);
  process.exit(1);
}

console.log(`Tabel people siap (${people.length} baris):`);
for (const p of people) {
  console.log(`- ${p.id}: ${p.name} <${p.email}> [role=${p.role}, active=${p.active}]`);
}

const { data: authData, error: authError } = await supabase.auth.admin.listUsers({ page: 1, perPage: 20 });
if (authError) {
  console.error('Gagal membaca daftar pengguna Supabase Auth:', authError.message);
  process.exit(1);
}

console.log(`\nPengguna Supabase Auth terdaftar: ${authData.users.length}`);
for (const u of authData.users) {
  console.log(`- ${u.email} (provider: ${u.app_metadata?.provider ?? 'email'})`);
}

console.log('\nChecklist konfigurasi Supabase Auth:');
console.log(`1. NEXT_PUBLIC_SUPABASE_URL: ${process.env.NEXT_PUBLIC_SUPABASE_URL ? 'terisi' : 'BELUM DIISI'}`);
console.log(`2. NEXT_PUBLIC_SUPABASE_ANON_KEY: ${anonKey ? 'terisi' : 'BELUM DIISI (mode demo terbuka aktif)'}`);
console.log(`3. Redirect URL di Supabase Dashboard -> Authentication -> URL Configuration:`);
console.log(`   ${siteUrl.replace(/\/$/, '')}/auth/callback`);
console.log('4. Aktifkan provider Email/Password dan Google di Authentication -> Providers.');

