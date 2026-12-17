// Membuat/memperbarui akun uji juri di Supabase Auth.
// Jalankan: npm run setup:auth (butuh SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
// DEMO_PM_EMAIL, DEMO_PM_PASSWORD di .env.local).
const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(
  /\/rest\/v1\/?$/,
  ''
).replace(/\/$/, '');
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const email = (process.env.DEMO_PM_EMAIL || 'juri@louis.test').toLowerCase();
const password = process.env.DEMO_PM_PASSWORD || 'juri-louis-2027';

if (!url || !key) {
  console.error('SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib ada di .env.local');
  process.exit(1);
}

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  'Content-Type': 'application/json',
};

async function findUser() {
  const res = await fetch(`${url}/auth/v1/admin/users?per_page=1000`, { headers });
  if (!res.ok) throw new Error(`gagal membaca daftar user: ${res.status}`);
  const body = await res.json();
  const users = Array.isArray(body) ? body : body.users || [];
  return users.find((u) => (u.email || '').toLowerCase() === email) || null;
}

const existing = await findUser();
let res;
if (existing) {
  res = await fetch(`${url}/auth/v1/admin/users/${existing.id}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ password, email_confirm: true }),
  });
} else {
  res = await fetch(`${url}/auth/v1/admin/users`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
}

if (!res.ok) {
  console.error(`Gagal membuat akun uji: ${res.status} ${await res.text()}`);
  process.exit(1);
}
console.log(`${existing ? 'diperbarui' : 'dibuat'}: ${email} (peran PM lewat DEMO_PM_EMAIL)`);
