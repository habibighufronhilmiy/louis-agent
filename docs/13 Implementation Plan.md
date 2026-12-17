# 13 Implementation Plan

Status per 8 Desember 2026.

## Fase 1 — fondasi (selesai)

- [x] Repo Next.js 16, TypeScript strict, Tailwind 4
- [x] Skema data lima koleksi dan seed sintetis
- [x] `src/lib/db.ts` dengan penulisan berurutan
- [x] Helper tanggal lokal (`src/lib/date.ts`) dan test-nya
- [x] Token HMAC untuk halaman anggota
- [x] CI: test + build
- [x] README sembilan bagian

## Fase 2 — agen (selesai, kecuali evaluasi model)

- [x] Skema keluaran Zod
- [x] Rantai model primer → fallback → aturan deterministik
- [x] Pemeriksaan kutipan (`isGrounded`, minimal 20 karakter)
- [x] Resolusi pemilik dari nama atau kutipan
- [x] Pemeriksaan kalender (tenggat lampau, akhir pekan)
- [x] Deteksi tugas berulang (Jaccard ≥ 0,5)
- [x] Jejak agen empat langkah, disimpan di rapat
- [ ] Evaluasi pada transkrip nyata dengan kunci API (butuh `GEMINI_API_KEY`)
- [ ] Penyetelan prompt berdasarkan hasil evaluasi

## Fase 3 — dua gerbang (selesai)

- [x] Gate 1: ubah judul/pemilik/tenggat, buang, setujui
- [x] Tugas tanpa pemilik tidak ditagih
- [x] Gate 2: draft pesan bisa diedit, disetujui, atau ditolak
- [x] Pengiriman email lewat Brevo bila tersedia
- [x] Audit per kejadian, termasuk aktor `louis`

## Fase 4 — penjadwal (selesai)

- [x] Aturan frekuensi, jam kerja, ambang eskalasi
- [x] Idempotensi terhadap usulan yang menunggu
- [x] Eskalasi diarahkan ke atasan
- [x] Tugas `blocked` langsung diusulkan eskalasi
- [x] Route `/api/cron/remind` dengan secret opsional
- [x] Tombol jalankan manual untuk demo

## Fase 5 — anggota (selesai)

- [x] Halaman `/t/[token]`
- [x] Selesai wajib bukti
- [x] Terhambat memicu eskalasi
- [x] Perpanjangan 3 hari
- [x] Riwayat tugas

## Fase 6 — penyimpanan produksi (teruji di proyek nyata)

- [x] Adapter Supabase + fallback JSON di balik `src/lib/db.ts`
- [x] Migrasi `supabase/migrations/0001_init.sql` (tabel, indeks, RLS)
- [x] Unik parsial untuk usulan pending
- [x] Seed demo otomatis saat tabel kosong
- [x] Uji jalur Supabase terhadap proyek nyata (8 Des 2026: migrasi, seed, CRUD,
  cron, gerbang 2, halaman token, reset)
- [x] Uji beban ringan: 50 tugas, 200 kejadian (`tests/load/store.test.ts`;
  jalur file store, save/read + `runChase`; adapter Supabase sudah diuji pada
  volume demo)

## Fase 7 — identitas (sebagian)

- [x] Login Google + email/password lewat Supabase Auth (opsional lewat env)
- [x] Peran: PM dan anggota (kolom `role` + `active` di `people`)
- [x] Aksi tulis dijaga `requirePm`; kronologi audit memakai nama PM yang login
- [x] Undang anggota lewat email (Brevo) dan halaman `/tasks/mine`
- [ ] Otorisasi per rapat/workspace (saat ini satu workspace)
- [ ] Hapus `src/lib/session.ts` untuk nama aktor (masih dipakai sebagai fallback mode demo)

## Fase 8 — rilis dan materi (sebagian)

- [x] Deploy produksi: https://louis-agent.vercel.app (8 Des 2026), env lengkap
- [x] Cron produksi diuji: Bearer 200 (4 usulan), tanpa auth 401
- [x] Evaluasi model dan laporan di `docs/16`
- [ ] Uji interaksi UI (setujui pengingat) langsung dari URL publik
- [ ] Proposal final (`docs/20`)
- [ ] Poster 1080 × 1350
- [ ] Video satu take (`docs/21`)
- [ ] Latihan tanya jawab

## Urutan kalau waktu menyempit

1. Deploy + Supabase (wajib; tanpa ini demo tidak bisa diakses juri).
2. Evaluasi model dan perbaikan prompt.
3. Proposal, poster, video.
4. Login dan peran (boleh dikorbankan; sudah dinyatakan di batasan).
5. Transkripsi audio (boleh tidak ada).
