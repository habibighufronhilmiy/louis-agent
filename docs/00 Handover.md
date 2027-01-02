# 00 Handover

## Status (28 Desember 2026)

- Repo: https://github.com/habibighufronhilmiy/louis-agent
- **Kode terbaru ada di `dev`** dan semua PR fitur sudah di-merge (#107–#125):
  Brevo, auth Supabase + peran + tim, error boundary, ringkasan mingguan,
  ekspor CSV, PWA, rapat online Jitsi, UI tim, UI perpanjangan/audit/CSV, dan
  poster 1080×1350. Jumlah test sengaja tidak dicatat di sini; lihat CI.
- **Produksi masih versi 22 Des (`main` = `96e787c`)** di
  https://louis-agent.vercel.app. Rilis `dev` → `main` menunggu:
  1. migrasi `0005_people_role.sql` dan `0006_online_meetings.sql` di Supabase;
  2. env Vercel Production: `NEXT_PUBLIC_SUPABASE_URL`,
     `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `DEMO_PM_EMAIL`, `DEMO_PM_PASSWORD`,
     `BREVO_API_KEY`, `BREVO_FROM`, `DIGEST_EMAIL` (opsional);
  3. provider Email/Password (dan Google bila perlu) di Supabase Auth;
  4. `npm run setup:auth` dan verifikasi pengirim Brevo.
- Evaluasi model 17 Des 2026 pada 15 transkrip sintetis: presisi, recall,
  pemilik, tanggal, kutipan sah semuanya 1,000 (`docs/16`).
- Penyimpanan: adapter Supabase (tabel penuh + RLS) dipakai sebagai jalur
  produksi; berkas JSON tetap untuk lokal. Auth Supabase + peran `pm`/`member`
  ada di `dev`; tanpa `NEXT_PUBLIC_SUPABASE_ANON_KEY` aplikasi tetap mode demo
  terbuka.
- Verifikasi lokal terakhir: lint, typecheck, test, build hijau; alur UI
  (login demo, rapat online + ICS + tempel transkrip) diuji dengan Playwright
  pada store file.

## Keputusan

- Nama produk: **Louis**, agen tindak lanjut rapat. Tagline: *Rapat selesai,
  tindak lanjut jalan.*
- Bentuk produk: web app Next.js, satu codebase, dua wajah (dashboard PM dan
  halaman anggota lewat tautan bertoken). Tidak ada aplikasi mobile native.
- Model: Gemini Flash Lite -> Gemini Flash -> ekstraksi rule-based.
- Gerbang manusia dua titik: review usulan (gate 1) dan persetujuan
  pengingat/eskalasi (gate 2).
- Penyimpanan: Supabase (Postgres) untuk produksi, JSON untuk lokal.
- Penjadwalan: cron harian memanggil `/api/cron/remind`, hasilnya hanya usulan.
- Email: Brevo opsional. Tanpa kunci, keputusan tetap tercatat di audit dan
  halaman Persetujuan.
- Branch protection aktif di `main` dan `dev`: wajib PR, wajib check `verify`,
  tanpa force push, tanpa hapus branch. Admin masih bisa bypass (disengaja agar
  tidak terkunci saat tenggat).
- Pola teknis: rantai model dengan fallback deterministik, validasi keluaran
  dengan Zod, gerbang manusia, dan pengujian unit untuk setiap aturan.

## Risiko terbuka

- Produksi belum dirilis dengan kode `dev`; migrasi `0005`/`0006` dan env
  Vercel belum terpasang. Jangan merge `dev` → `main` sebelum keduanya beres.
- Penyimpanan JSON lokal tidak aman untuk lebih dari satu instance; adaptor
  Supabase masih menulis seluruh snapshot (belum atomik per entitas).
- Google OAuth, pendaftaran email/password, Brevo, ringkasan Senin, CSV, PWA,
  dan rapat online belum diuji end-to-end di produksi (baru unit test + lokal).
- Ruang Jitsi publik bisa dimasuki siapa pun yang punya tautan; rekaman rapat
  tidak otomatis menjadi transkrip. Undangan email otomatis saat menambah
  anggota di `/people` belum ada (hanya catatan di UI).
- Belum ada rate limit ekstraksi, retensi transkrip 90 hari, penyamaran PII,
  atau kedaluwarsa/pencabutan token `/t/*`.
- Tenggat kompetisi 6 Januari 2027: video belum direkam, proposal final belum
  dirakit, latihan Q&A belum dilakukan; poster PNG sudah ada di
  `docs/poster/poster-louis-1080x1350.png`.

## Langkah berikutnya

1. Jalankan migrasi `0005_people_role.sql` dan `0006_online_meetings.sql`, isi
   env Vercel, aktifkan provider Auth, jalankan `npm run setup:auth`, verifikasi
   pengirim Brevo.
2. Merge `dev` → `main`, tunggu deploy, verifikasi produksi: login akun uji,
   kirim undangan/rapat online, gate 2 `sent`, ringkasan Senin, CSV, PWA, ambil
   ulang screenshot.
3. Jalankan QA matrix `docs/qa/qa-matrix.md` di produksi dan catat temuan.
4. Rekam video (`docs/21`), rakit proposal final (`docs/20`), latihan Q&A
   (`docs/15`), unggah sebelum 6 Jan 2027.
5. Pasca-lomba: RPC/penulisan atomik Supabase, rate limit, retensi transkrip,
   penyamaran PII, undangan email otomatis `/people`.


## Catatan sesi

- 2026-12-07: scaffold dibuat. Bug zona waktu ditemukan lewat test: tanggal
  lokal diubah dengan `toISOString()` sehingga mundur satu hari di WIB. Diperbaiki
  dengan `src/lib/date.ts`. Ambang kutipan dinaikkan dari 8 ke 20 karakter karena
  kutipan pendek lolos pemeriksaan. Ambang kemiripan tugas berulang diturunkan
  ke 0,5 setelah diuji pada kalimat nyata. Semua tercatat di `docs/17`.
- 2026-12-07: proyek dipindah ke `Documents/lomba3`, build dan test diulang di
  lokasi baru, hasil tetap hijau.
- 2026-12-07: auth cron diperbaiki untuk Vercel (`Authorization: Bearer`), route
  gagal tertutup di produksi tanpa `CRON_SECRET`, dan `vercel.json` menjadwalkan
  `0 9 * * *` UTC (16.00 WIB); pemeriksaan jam kerja kini memakai `Asia/Jakarta`,
  bukan jam server.
- 2026-12-08: gerbang 1 tidak lagi bisa menyetujui massal usulan keyakinan rendah
  (A-09) dan semua tombol gerbang kini punya keadaan memuat (A-10). Lint,
  typecheck, dan build hijau.
- 2026-12-08: jalur Supabase diuji pada proyek nyata. 5 tabel terbaca, seed
  menghasilkan 4 people / 3 meetings / 9 tasks / 22 events / 1 approval. Cron
  menolak tanpa Bearer (401) dan menerima dengan Bearer (200), lalu mengusulkan
  2 pengingat tanpa duplikat. Gerbang 2 mengubah tugas menjadi `nudged`, halaman
  token menutup tugas dengan bukti, dan `resetDb()` mengembalikan seed. Catatan:
  hitungan null di `check:db` disebabkan `SUPABASE_URL` diisi REST endpoint
  (`.../rest/v1/`), bukan Project URL; sudah dinormalkan di #16/#17.
- 2026-12-08: adapter Supabase menangani bentrok `approvals_pending_unique`
  (23505) dengan mempertahankan usulan pending yang tersimpan, membuang
  duplikat dari snapshot, lalu mencoba simpan sekali lagi. Test baru di
  `tests/lib/db/supabase-store.test.ts`. Lint, typecheck, test, dan build
  hijau.
- 2026-12-08: perpanjangan tugas tanpa tenggat memakai `today()` dengan
  kalender Asia/Jakarta (`toDateOnlyInJakarta`), bukan `toISOString()` atau
  tanggal lokal server; test regresi memakai instant UTC tanpa mock di
  `tests/tasks/service.test.ts`. Lint, typecheck, test, dan build hijau.
- 2026-12-08: gerbang 2 menampilkan kutipan sumber, pemilik, tenggat, dan penanda
  keyakinan rendah di samping tombol setuju, lalu melaporkan hasil keputusan yang
  sebenarnya: terkirim, tercatat tanpa email, gagal kirim, ditolak, atau usulan
  yang sudah diproses (A-11).
- 2026-12-08: desain antarmuka diganti (docs/08). Header hijau gelap + lime,
  alur empat tahap sebagai elemen khas, tanpa serif/krem, tanpa kartu per baris,
  inisial satu warna. Screenshot dan poster harus diambil ulang setelah rilis.
- 2026-12-08: status `overdue` dihapus dari tipe dan constraint
  `tasks_status_check` lewat migrasi `0002`; baris `overdue` lama dipindahkan ke
  `assigned`. Lint, typecheck, test, dan build hijau.
- 2026-12-10: alur inti ditutup. Pengingat kini membawa tautan pemilik; eskalasi
  membawa tautan baca untuk atasan; status tugas baru berubah setelah email
  berhasil; jam kerja memakai WIB; perpanjangan menjadi usulan yang perlu
  disetujui. Ditambah halaman Tim, edit tugas, dan pembatalan tugas.
- 2026-12-10: migrasi `0002`-`0004` dijalankan di Supabase, lalu dirilis ke
  produksi. Alur perpanjangan diuji nyata di produksi: usulan dibuat, disetujui,
  tenggat `t_03` berubah ke `2026-12-11`, kejadian `extension_approved` tercatat,
  dan tautan atasan terbukti hanya baca. Screenshot diambil ulang dari produksi.
- 2026-12-17: fondasi Supabase Auth ditambahkan (`0005_people_role.sql`,
  `@supabase/ssr`, `src/proxy.ts`, `/auth/callback`, `requirePm()` di aksi
  tulis, `scripts/setup-auth.mjs`); mode demo terbuka tetap aktif bila
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` kosong.
- 2026-12-17: email transaksional diganti dari Resend ke Brevo (`BREVO_API_KEY`,
  `BREVO_FROM`) lewat `src/lib/email.ts`.
- 2026-12-18: ringkasan mingguan deterministik hari Senin WIB ditambahkan di
  `src/features/agent/digest.ts` dan dihubungkan ke `/api/cron/remind`
  (`DIGEST_EMAIL` opsional, melewati domain `.test`).
- 2026-12-25: rapat online ringan ditambahkan: `/meetings/online` membuat ruang
  Jitsi acak, mengirim undangan Brevo + tautan unduhan `.ics`
  (`/meetings/[id]/ics`), dan halaman rapat bisa diisi transkrip setelah rapat.
  Migrasi `0006_online_meetings.sql` wajib dijalankan sebelum rilis.
- 2026-12-27: UI autentikasi (R1: `/login`, `/register`, `/tasks/mine`, header
  Masuk/Keluar + nama, bottom nav "Saya" untuk anggota) disiapkan; `redirectTo`
  OAuth dan pendaftaran memakai `NEXT_PUBLIC_SITE_URL` (`resolveAuthOrigin`),
  serta `npm run setup:auth` membuat/memperbarui akun uji juri PM dari
  `DEMO_PM_EMAIL` dan `DEMO_PM_PASSWORD`.
- 2027-01-03: workspace self-serve ditambahkan: pendaftar baru tanpa undangan
  diarahkan ke `/onboarding`, membuat workspace sendiri dan otomatis jadi PM;
  semua data (people/meetings/tasks/events/approvals) terfilter per
  `workspaceId`; halaman pengelola wajib login, anggota hanya `/tasks/mine` dan
  `/t/*`. Migrasi `0007_workspaces.sql` wajib dijalankan sebelum rilis.
