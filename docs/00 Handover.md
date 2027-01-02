# 00 Handover

## Status (3 Januari 2027)

- Repo: https://github.com/habibighufronhilmiy/louis-agent
- **Produksi live** di https://louis-agent.vercel.app (`main` = `1a19ec9`):
  Brevo, auth Supabase (Email/Password + Google), peran PM/anggota, error
  boundary, ringkasan mingguan, ekspor CSV, PWA, rapat online Jitsi + ICS,
  edit tim, perpanjangan 1–7 hari, filter audit, workspace self-serve dengan
  isolasi data per workspace, lupa/reset kata sandi, undangan bertoken,
  `/settings`, serta pencatatan rapat langsung Gemini Transcribe Live 1 +
  ringkasan otomatis di `/meetings/[id]/catat` untuk semua anggota workspace
  (PR #107–#144). Jumlah test lihat status CI.
- Migrasi Supabase `0001`–`0009` sudah dijalankan (termasuk
  `0007_workspaces.sql`, `0008_people_invite.sql`, dan
  `0009_meeting_summary.sql`). Env Vercel Production:
  Supabase URL + anon key, `BREVO_API_KEY`/`BREVO_FROM`,
  `DEMO_PM_EMAIL`/`DEMO_PM_PASSWORD`, `DIGEST_EMAIL`, Gemini,
  `TOKEN_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`.
- Akun uji juri: `juri@louis.test` / `LouisJuri2026` (PM, workspace
  `Studio Demo`). Pengguna baru login Google/email → `/onboarding` → membuat
  workspace sendiri dan otomatis jadi PM.
- Verifikasi produksi 2 Jan 2027: login PM demo, login akun baru → onboarding →
  workspace baru, isolasi data (0 tugas, tim hanya diri sendiri), buat rapat,
  `/t/*` tetap terbuka, undangan Brevo rapat online terkirim, ICS benar.
- Verifikasi produksi 3 Jan 2027: workspace uji → `/meetings/[id]/catat` →
  transkripsi live Gemini dengan audio sintetis → simpan → ringkasan + Gerbang 1;
  login anggota melihat daftar rapat workspace, membuka halaman catat, dan bisa
  memulai transkripsi Gemini (bukan dialihkan). Data uji dibersihkan.
- Evaluasi model 17 Des 2026 pada 15 transkrip sintetis: presisi, recall,
  pemilik, tanggal, kutipan sah semuanya 1,000 (`docs/16`).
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

- Adaptor Supabase masih menulis seluruh snapshot (belum atomik per entitas);
  berkas JSON lokal hanya aman untuk satu proses.
- Satu email hanya untuk satu workspace (belum multi-workspace membership) dan
  belum ada admin perusahaan/SSO; pemilihan PM sepenuhnya self-serve.
- Ruang Jitsi publik bisa dimasuki siapa pun yang punya tautan. Pencatatan
  langsung memakai Gemini Transcribe Live 1 (gratis, kuota 50.000 TPM); sesi
  diputar ulang tiap 9 menit karena batas 10 menit per sesi. Audio tab hanya
  Chrome/Edge desktop; fallback Web Speech API hanya untuk mikrofon; belum ada
  pemisahan pembicara otomatis. Token `/t/*` belum punya kedaluwarsa/cabut.
- Belum ada rate limit ekstraksi/transkripsi, retensi transkrip 90 hari, atau
  penyamaran PII.
- Tenggat kompetisi 6 Januari 2027: video belum direkam, proposal belum
  dikonversi ke Word/PDF + sampul resmi, latihan Q&A belum dilakukan; poster PNG
  sudah ada di `docs/poster/poster-louis-1080x1350.png`.
## Langkah berikutnya

1. 3–5 Jan 2027: finalisasi proposal (`docs/proposal/proposal-final.md` → Word/PDF
   sesuai checklist `docs/20` + sampul resmi), cek poster final, latihan Q&A
   (`docs/15`), rekam video satu take (`docs/21`), unggah sebelum 6 Jan 23.59 WIB.
2. Opsional: refresh screenshot produksi setelah rilis workspace dan jalankan
   sisa QA matrix `docs/qa/qa-matrix.md` di produksi.
3. Pasca-lomba: RPC/penulisan atomik Supabase, multi-workspace membership/admin,
   SSO Google Workspace, rate limit, retensi transkrip, penyamaran PII, token
   kedaluwarsa/cabut, dan verifikasi login Google dengan akun Google nyata.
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
- 2027-01-03: lupa/reset kata sandi, undangan bertoken `/invite/<token>` +
  status undangan di `/people`, dan `/settings` (ganti nama/hapus workspace;
  `w_demo` dilindungi) ditambahkan. Migrasi `0008_people_invite.sql` wajib
  dijalankan sebelum rilis.
- 2027-01-03: pencatatan rapat langsung ditambahkan untuk semua anggota
  workspace di `/meetings/[id]/catat`: mikrofon (wajib speaker) atau audio tab
  (Chrome/Edge desktop), transkrip live via `gemini-transcribe-live-1` +
  token efemeral dari server, fallback Web Speech API untuk mikrofon, jeda
  putar ulang sesi 9 menit, simpan → ringkasan Gemini (fallback deterministik)
  → ekstraksi Louis. Migrasi `0009_meeting_summary.sql` wajib dijalankan
  sebelum rilis. Diuji lokal end-to-end (Playwright + audio TTS sintetis).
- 2027-01-03: pembersihan dokumen status setelah rilis PR #143/#144; produksi
  `1a19ec9` memuat pencatatan rapat langsung + ringkasan otomatis, terverifikasi
  untuk PM dan anggota workspace uji.
