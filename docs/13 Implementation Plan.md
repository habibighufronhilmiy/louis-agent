# 13 Implementation Plan

Status per 24 Desember 2026.

## Fase 1 — fondasi (selesai)

- [x] Repo Next.js 16, TypeScript strict, Tailwind 4
- [x] Skema data lima koleksi dan seed sintetis
- [x] `src/lib/db.ts` dengan penulisan berurutan
- [x] Helper tanggal lokal (`src/lib/date.ts`) dan test-nya
- [x] Token HMAC untuk halaman anggota
- [x] CI: test + build
- [x] README sembilan bagian

## Fase 2 — agen (selesai pada dataset sintetis)

- [x] Skema keluaran Zod
- [x] Rantai model primer → fallback → aturan deterministik
- [x] Pemeriksaan kutipan (`isGrounded`, minimal 20 karakter)
- [x] Resolusi pemilik dari nama atau kutipan
- [x] Pemeriksaan kalender (tenggat lampau, akhir pekan)
- [x] Deteksi tugas berulang (Jaccard ≥ 0,5)
- [x] Jejak agen empat langkah, disimpan di rapat
- [x] Evaluasi 15 transkrip sintetis + akurasi tanggal otomatis (`docs/16`, 17 Des 2026)
- [x] Penyetelan prompt berdasarkan hasil evaluasi (seluruh metrik `1,000` di PR #77)
- [ ] Evaluasi pada transkrip nyata berizin (pasca-lomba)

## Fase 3 — dua gerbang (selesai)

- [x] Gate 1: ubah judul/pemilik/tenggat, buang, setujui, guard keyakinan < 0,6
- [x] Tugas tanpa pemilik (`unassigned`) tidak ditagih
- [x] Gate 2: draft pesan bisa diedit, disetujui, atau ditolak (pengingat, eskalasi, perpanjangan)
- [x] Pengiriman email lewat Brevo bila tersedia (PR #107), kirim dulu baru ubah status (`send_failed`)
- [x] Audit per kejadian, termasuk aktor `louis`

## Fase 4 — penjadwal (selesai)

- [x] Aturan frekuensi, jam kerja `Asia/Jakarta`, ambang eskalasi
- [x] Idempotensi terhadap usulan yang menunggu
- [x] Eskalasi diarahkan ke atasan dengan tautan peran `v` hanya baca
- [x] Tugas `blocked` langsung diusulkan eskalasi
- [x] Ringkasan mingguan deterministik Senin WIB (`src/features/agent/digest.ts`, PR #109)
- [x] Route `/api/cron/remind` dengan Bearer `CRON_SECRET`
- [x] Tombol jalankan manual untuk demo

## Fase 5 — anggota & produktivitas (sebagian besar selesai)

- [x] Halaman `/t/[token]` (peran `m` pemilik & peran `v` atasan hanya baca)
- [x] Selesai wajib bukti minimal 3 karakter
- [x] Terhambat memicu eskalasi
- [x] Usulan perpanjangan lewat Gerbang 2 (`extension_approved`; rentang 1–7 hari di PR #113)
- [x] Riwayat tugas, halaman `/people` dan `/tasks/[id]`
- [x] Ekspor CSV (`GET /tasks/export`, PR #111) dan PWA ringan (`manifest.ts` + ikon, PR #112)

## Fase 6 — penyimpanan produksi & CI (selesai)

- [x] Adapter Supabase + fallback JSON di balik `src/lib/db.ts`
- [x] Migrasi `supabase/migrations/0001`–`0005` (tabel, indeks, constraint, peran)
- [x] Unik parsial untuk usulan pending
- [x] Seed demo otomatis saat tabel kosong
- [x] Uji jalur Supabase terhadap proyek nyata (8 & 10 Des 2026: migrasi, seed, CRUD,
  cron, gerbang 2, perpanjangan, halaman token, reset)
- [x] Uji beban ringan: 50 tugas, 200 kejadian (`tests/load/store.test.ts`;
  jalur file store, save/read + `runChase`; adapter Supabase sudah diuji pada
  volume demo)
- [x] CI `verify` mencakup lint, typecheck, test, build, dan smoke test (PR #110)

## Fase 7 — identitas (sebagian)

- [x] Fondasi Supabase Auth (`@supabase/ssr`, `0005_people_role.sql`, `/auth/callback`, `proxy.ts`, `requirePm()`, PR #108)
- [x] Peran PM dan anggota + status `active` (mode demo terbuka bila `NEXT_PUBLIC_SUPABASE_ANON_KEY` kosong)
- [ ] UI `/login`, `/register`, `/tasks/mine` dan navigasi berbasis peran (PR terbuka #115)
- [ ] Otorisasi per rapat (pasca-lomba)

## Fase 8 — rilis dan materi (sebagian)

- [x] Deploy produksi: https://louis-agent.vercel.app (env lengkap)
- [x] Cron produksi diuji: Bearer 200, tanpa auth 401
- [x] Evaluasi model 15 transkrip dan laporan di `docs/16` (17 Des 2026)
- [x] Uji interaksi UI langsung dari URL publik (`docs/qa/prod-ui-verification-2026-12-09.md` & catatan 10 Des di `docs/00`)
- [ ] Proposal final PDF (`docs/20`, draf B/D/E/F/G/I disiapkan)
- [ ] Poster final `1080 × 1350` (spesifikasi & angka terverifikasi di `docs/poster/konten-poster.md`, eksekusi desain oleh Radit `R6`)
- [ ] Video satu take (`docs/21`)
- [ ] Latihan tanya jawab (`docs/15`)

## Urutan kalau waktu menyempit

1. Deploy + Supabase (wajib; tanpa ini demo tidak bisa diakses juri).
2. Evaluasi model dan perbaikan prompt.
3. Proposal, poster, video.
4. Login dan peran (boleh dikorbankan; sudah dinyatakan di batasan).
5. Transkripsi audio (boleh tidak ada).
