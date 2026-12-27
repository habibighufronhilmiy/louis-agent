import { createClient } from '@supabase/supabase-js';

const rawUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const url = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
const demoEmail = (process.env.DEMO_PM_EMAIL || '').trim().toLowerCase();
const demoPassword = process.env.DEMO_PM_PASSWORD || '';
const demoName = (process.env.DEMO_PM_NAME || 'Juri Demo (PM)').trim();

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
  .limit(100);

if (peopleError) {
  console.error(
    'Gagal membaca kolom role/active di people. Pastikan migrasi 0005_people_role.sql sudah dijalankan.'
  );
  console.error(peopleError.message);
  process.exit(1);
}

const { data: authData, error: authError } = await supabase.auth.admin.listUsers({
  page: 1,
  perPage: 200,
});
if (authError) {
  console.error('Gagal membaca daftar pengguna Supabase Auth:', authError.message);
  process.exit(1);
}

if (demoEmail && demoPassword) {
  if (demoPassword.length < 6) {
    console.error('DEMO_PM_PASSWORD minimal 6 karakter.');
    process.exit(1);
  }

  const existingAuth = authData.users.find(
    (u) => (u.email || '').trim().toLowerCase() === demoEmail
  );

  if (existingAuth) {
    const { error } = await supabase.auth.admin.updateUserById(existingAuth.id, {
      password: demoPassword,
      email_confirm: true,
      user_metadata: { full_name: demoName },
    });
    if (error) {
      console.error('Gagal memperbarui akun uji juri di Supabase Auth:', error.message);
      process.exit(1);
    }
    console.log(`Akun uji juri diperbarui di Supabase Auth: ${demoEmail}`);
  } else {
    const { error } = await supabase.auth.admin.createUser({
      email: demoEmail,
      password: demoPassword,
      email_confirm: true,
      user_metadata: { full_name: demoName },
    });
    if (error) {
      console.error('Gagal membuat akun uji juri di Supabase Auth:', error.message);
      process.exit(1);
    }
    console.log(`Akun uji juri dibuat di Supabase Auth: ${demoEmail}`);
  }

  const existingPerson = people.find((p) => p.email.trim().toLowerCase() === demoEmail);
  if (existingPerson) {
    if (existingPerson.role !== 'pm' || !existingPerson.active) {
      const { error } = await supabase
        .from('people')
        .update({ role: 'pm', active: true })
        .eq('id', existingPerson.id);
      if (error) {
        console.error('Gagal menyetel peran PM di tabel people:', error.message);
        process.exit(1);
      }
      console.log(`Peran PM diaktifkan untuk ${existingPerson.id} (${demoEmail})`);
    }
  } else {
    const { error } = await supabase.from('people').insert({
      id: 'p_demo_pm',
      name: demoName,
      email: demoEmail,
      manager_id: null,
      role: 'pm',
      active: true,
    });
    if (error) {
      console.error('Gagal menambah akun uji juri ke tabel people:', error.message);
      process.exit(1);
    }
    console.log(`Baris PM ditambahkan ke tabel people: p_demo_pm (${demoEmail})`);
  }
} else if (demoEmail || demoPassword) {
  console.warn('Isi DEMO_PM_EMAIL dan DEMO_PM_PASSWORD bersamaan agar akun uji juri dibuat.');
}

const { data: latestPeople } = await supabase
  .from('people')
  .select('id, name, email, role, active')
  .limit(100);
const { data: latestAuth } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 });

const rows = latestPeople ?? people;
const users = latestAuth?.users ?? authData.users;

console.log(`\nTabel people siap (${rows.length} baris):`);
for (const p of rows) {
  console.log(`- ${p.id}: ${p.name} <${p.email}> [role=${p.role}, active=${p.active}]`);
}

console.log(`\nPengguna Supabase Auth terdaftar: ${users.length}`);
for (const u of users) {
  console.log(`- ${u.email} (provider: ${u.app_metadata?.provider ?? 'email'})`);
}

console.log('\nChecklist konfigurasi Supabase Auth:');
console.log(
  `1. NEXT_PUBLIC_SUPABASE_URL: ${process.env.NEXT_PUBLIC_SUPABASE_URL ? 'terisi' : 'BELUM DIISI'}`
);
console.log(
  `2. NEXT_PUBLIC_SUPABASE_ANON_KEY: ${anonKey ? 'terisi' : 'BELUM DIISI (mode demo terbuka aktif)'}`
);
console.log('3. Redirect URL di Supabase Dashboard -> Authentication -> URL Configuration:');
console.log(`   ${siteUrl.replace(/\/$/, '')}/auth/callback`);
console.log('4. Aktifkan provider Email/Password dan Google di Authentication -> Providers.');
console.log(
  `5. DEMO_PM_EMAIL / DEMO_PM_PASSWORD: ${
    demoEmail && demoPassword
      ? `siap (${demoEmail})`
      : 'belum diisi (isi keduanya lalu jalankan npm run setup:auth untuk membuat akun uji juri)'
  }`
);
