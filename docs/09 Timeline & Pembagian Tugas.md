# 09 Timeline & Pembagian Tugas

## Peran

| Orang | Peran | Bagian yang harus dikuasai saat tanya jawab |
| --- | --- | --- |
| **Habibi** | Ketua, agen AI | Skema keluaran, rantai model, grounding, aturan keyakinan, alasan model tidak dipakai untuk tanggal |
| **Bryant** | Backend, infrastruktur | Penyimpanan, token, cron, idempotensi, audit, deploy |
| **Radit** | Frontend | Gate 1 dan 2, keputusan UX, aksesibilitas, halaman anggota |
| **Rafli** | Data, QA, materi | Seed sintetis, test, skrip video, poster, bagian masalah dan dampak |

Aturan: setiap orang menulis satu bagian proposal untuk bidangnya. Kalau ada yang
tidak bisa menjelaskan bagiannya saat latihan, pembagiannya yang salah.

## Pembagian tugas terbaru (17 Des 2026)

Status per 3 Jan 2027. Semua tugas teknis (B1–B7, R1–R6, F1–F5, H1–H3) sudah
di-merge, dirilis ke `main` (`eb44089`), dan terverifikasi di produksi,
termasuk workspace self-serve (PR #135) dan rapat online. Yang tersisa hanya
materi lomba: H4 (video), H5 (finalisasi proposal Word/PDF), H6/F6 (Q&A).

### Habibi — agen AI, rilis, materi

- [x] **H1** Prompt pemilik ambigu, tanggal relatif, `temperature: 0`
  (`src/lib/ai/router.ts`, `tests/ai/router.test.ts`)
- [x] **H2** Evaluasi ulang 15 transkrip: presisi, recall, pemilik, tanggal,
  kutipan sah semuanya 1,000 (`docs/16`, `docs/proposal/D-rancangan-teknis.md`,
  `data/eval/results/hasil-2026-12-17.json`)
- [x] **H3** Rilis `dev` ke `main` (termasuk migrasi 0005–0007 + env Vercel) dan verifikasi produksi 200
- [ ] **H4** Rekam video demo 150 detik satu take (`docs/21`), dibantu Rafli
- [ ] **H5** Finalisasi proposal: draf rakitan ada di `docs/proposal/proposal-final.md`; konversi Word/PDF + isi sampul resmi belum
- [ ] **H6** Pimpin latihan Q&A (`docs/15`)

### Bryant — backend, infrastruktur, keamanan

- [x] **B1** Ganti email transaksional Resend → Brevo: `src/lib/email.ts`
  (`POST https://api.brevo.com/v3/smtp/email`, header `api-key`), env
  `BREVO_API_KEY` + `BREVO_FROM`, test fetch mock, verifikasi pengirim di
  Brevo, pasang env Vercel, uji gate 2 nyata sampai audit `sent`
- [x] **B2** Auth Supabase: migrasi `0005_people_role.sql` (`people.role`,
  `people.active`, Dinda `pm`), provider Google + Email/Password, `@supabase/ssr`,
  `/auth/callback`, `proxy.ts`, `requirePm()` di semua aksi tulis (mode demo
  terbuka bila `NEXT_PUBLIC_SUPABASE_ANON_KEY` kosong), `scripts/setup-auth.mjs`,
  env `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [x] **B3** Ringkasan mingguan deterministik hari Senin WIB di
  `/api/cron/remind` (`src/features/agent/digest.ts`, `DIGEST_EMAIL` opsional,
  lewati email domain `.test`), test hari + hitungan + penerima
- [x] **B4** `updatePerson`, `setPersonActive`, `activePeople`, `createPerson`
  dengan `role` (`src/features/people/service.ts`); perpanjangan `days` 1–7
  default 3 (`src/features/tasks/service.ts`); tolak lingkaran atasan dan
  hilangnya PM aktif terakhir; test unit
- [x] **B5** CI: langkah `npm run typecheck` eksplisit, build + `npm run start`
  + `npm run smoke` (tambah `/people` di `scripts/smoke.mjs`); catat risiko tulis
  snapshot Supabase di `docs/11` (atau RPC per-entitas bila sempat)
- [x] **B6** Ekspor CSV: `src/features/tasks/export.ts` (`csvCell`,
  `tasksToCsv`) + `GET /tasks/export` (UTF-8 BOM, attachment `tugas-louis.csv`);
  test escaping
- [x] **B7** Review kode agen Habibi (`src/lib/ai/router.ts`) + tulis bagian
  arsitektur/keamanan proposal

### Radit — frontend, UX

- [x] **R1** `/login` (tombol Google, form email/password, kotak akun uji juri,
  pesan galat, state auth belum dikonfigurasi), `/register`, `/tasks/mine`;
  header Masuk/Keluar + nama; bottom nav anggota menampilkan "Saya"
- [x] **R2** `/people`: bagian "Ubah" (nama, email, atasan, peran), tombol
  Nonaktifkan/Aktifkan, tandai nonaktif, pilihan atasan dari `activePeople`,
  pilihan peran di form tambah, info undangan email; form hanya untuk PM
- [x] **R3** `src/app/error.tsx`, `not-found.tsx`, `loading.tsx`; form tulis di
  `/meetings/new`, `/meetings/[id]`, `/tasks/[id]`, `/approvals`, `/people`
  diganti pesan "Masuk sebagai PM" untuk non-PM; pesan `err` di `/approvals`
- [x] **R4** UI perpanjangan 1–7 hari di `/t/[token]`, filter tipe kejadian di
  `/audit`, tombol "Unduh CSV" di `/tasks`
- [x] **R5** PWA ringan: `src/app/manifest.ts`, ikon `public/icon-192.png` +
  `icon-512.png` dari `src/app/icon.svg`, `viewport.themeColor` (tanpa service
  worker)
- [x] **R6** Audit aksesibilitas (fokus, kontras, label, skip link, safe-area
  bottom nav) + desain poster 1080×1350 dari `docs/poster/konten-poster.md`

### Rafli — data, QA, materi

- [x] **F1** QA matrix di `docs/qa/qa-matrix.md`: login Google/password/daftar/
  logout, non-PM ditolak, `/t/*` tetap jalan, peran `v` hanya baca, Brevo
  `sent` vs `send_failed`, ringkasan Senin, perpanjangan 1–7 hari,
  edit/nonaktif anggota, CSV, manifest PWA
- [x] **F2** Test tambahan: peran email→PM/anggota (termasuk nonaktif & akun
  demo), aksi tanpa sesi ditolak, hitungan & penerima ringkasan mingguan,
  escaping CSV, batas perpanjangan 1–7 hari
- [x] **F3** Proposal bagian B, E, G, I dan kumpulkan bagian C/D dari Habibi &
  Bryant; angka harus konsisten dengan `docs/16`, jangan mengarang
- [x] **F4** Verifikasi angka `docs/poster/konten-poster.md`, serahkan desain ke
  Radit; siapkan data demo bersih + dampingi rekaman video (`docs/21`)
- [x] **F5** Sinkronkan dokumen usang: `docs/11`, `docs/13`, `docs/04` (rute
  `/people`, `/tasks/[id]`, `/login`, `/tasks/mine`)
- [ ] **F6** Ikut latihan Q&A, catat jawaban yang belum kuat

### Semua

- [ ] Latihan Q&A bersama sebelum 6 Jan 2027 (`docs/15`); setiap orang harus
  bisa menjelaskan bidangnya tanpa membaca catatan.

Aturan kerja yang sama tetap berlaku: branch dari `dev`, satu PR satu tujuan,
PR ke `dev`, review silang (Bryant membaca kode agen, Habibi membaca kode
frontend), dan perbarui `docs/00` di akhir sesi.

## Tenggat eksternal

- **9 Des 2026** — pendaftaran early bird ditutup (Rp69.000/tim).
- **6 Jan 2027, 23.59 WIB** — semua karya dikunci.
- **11 Jan 2027** — pengumuman finalis.
- **16 Jan 2027** — pitch deck finalis.
- **17 Jan 2027** — presentasi dan live demo.
- **30 Jan 2027** — awarding.

## Jadwal kerja

**7–9 Des — administrasi.** Daftar, bayar, KTM tiap anggota, bukti follow
@gdgoc.ipb, twibbon, nama tim. Tanpa ini semuanya berhenti.

**10–16 Des — fondasi.** Skema data final, seed sintetis, semua tool sebagai
fungsi yang bisa dipanggil, deploy pertama ke Vercel. Target: aplikasi bisa
menampilkan daftar tugas palsu dari penyimpanan.

**17–23 Des — inti (tidak boleh meleset).** Ekstraksi + grounding + resolusi
pemilik + gate 1 berjalan end-to-end. Kalau ini meleset, potong fitur lain, bukan
menggeser tanggal.

**24–30 Des — penagihan.** Email bertoken, cron, aturan frekuensi dan jam kerja,
gate 2, audit, halaman anggota. Deploy ulang.

**31 Des–3 Jan — pematangan.** Test tambahan, penanganan galat, README, proposal,
poster.

**4–6 Jan — pengumpulan.** Rekam video satu take, unggah, isi dashboard peserta.
Jangan menyisakan rekaman di hari terakhir.

## Milestone yang bisa diperiksa

| Tanggal | Bukti |
| --- | --- |
| 16 Des | `npm run build` sukses di Vercel, URL publik hidup |
| 23 Des | Transkrip contoh → 3 usulan → disetujui → muncul di `/tasks` |
| 30 Des | Penjadwal membuat usulan, disetujui, tugas berubah status, audit bertambah |
| 3 Jan | Proposal dan poster selesai, video tinggal direkam |
| 6 Jan | Enam berkas/tautan terunggah sebelum 23.59 |

## Ritme

- Satu repo, satu database bersama sejak hari pertama. Tidak ada penggabungan
  belakangan.
- Deploy mingguan, bukan di akhir.
- Setiap akhir sesi: perbarui `docs/00` dan commit dengan pesan `docs: update
  handover`.
- Review silang: Bryant membaca kode agen, Habibi membaca kode frontend. Tujuannya
  supaya tidak ada bagian yang hanya dipahami satu orang.
