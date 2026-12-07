# plan.md

Rencana kerja ringkas. Rinciannya di `docs/13 Implementation Plan.md`.

## Sprint sekarang: fondasi

- [x] Scaffold Next.js, TypeScript, Tailwind
- [x] Skema data dan seed sintetis
- [x] Ekstraksi + pemeriksaan kutipan
- [x] Dua gerbang persetujuan
- [x] Penjadwal dan aturan penagihan
- [x] Halaman anggota bertoken
- [x] Audit dan jejak agen
- [x] Adapter Supabase + SQL migrasi (fallback JSON untuk lokal)
- [x] 32 test, lint, build hijau

## Sprint berikut: rilis

- [ ] Isi `GEMINI_API_KEY`, jalankan evaluasi 10 transkrip (`data/eval`)
- [ ] Buat proyek Supabase, jalankan migrasi, uji jalur Supabase
- [ ] Deploy Vercel, uji alur penuh dari URL publik
- [ ] Tangkapan layar untuk lampiran proposal
- [ ] Proposal, poster, video (`docs/20`, `docs/21`)

## Batas yang disepakati

- Tidak ada fitur baru setelah video direkam.
- Setiap perubahan perilaku agen wajib disertai test dan catatan di `docs/17`.
- Semua merge lewat PR, sesuai `AGENTS.md`.
