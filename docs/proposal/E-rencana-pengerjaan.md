# Draf bagian E — Rencana Pengerjaan

Untuk ditempel ke proposal (bagian E), target ±1 halaman (Times New Roman 12,
spasi 1,5). Mengikuti kerangka `docs/20` dan pembagian peran aktual pada
`docs/09`.

## E.1 Pembagian peran teknis

Pengembangan dikerjakan secara paralel pada satu repositori bersama
(`main` produksi, `dev` integrasi, satu PR per tujuan dengan CI wajib hijau dan
review silang antaranggota):

| Anggota | Alur kerja | Tanggung jawab utama |
| --- | --- | --- |
| **Habibi** | W1 — Ketua & agen AI | Desain prompt, kontrak keluaran Zod, rantai model + fallback, evaluasi model (`docs/16`), integrasi PR, dan rilis produksi. |
| **Bryant** | W2 — Backend & infrastruktur | Penyimpanan Supabase Postgres + migrasi SQL, autentikasi Supabase & guard PM, email transaksional Brevo, penjadwal cron + ringkasan mingguan WIB, ekspor CSV, dan CI. |
| **Radit** | W3 — Frontend & UX | Antarmuka dasbor PM, Gerbang 1 & Gerbang 2, halaman anggota bertoken, halaman login/tim, PWA ringan, aksesibilitas, dan eksekusi desain poster. |
| **Rafli** | W4 — Data, QA, materi | Data seed & dataset uji sintetis (15 transkrip), pengujian otomatis dan QA matrix, sinkronisasi dokumen, naskah video demo, spesifikasi poster, serta draf proposal bagian masalah, rencana, dampak, kesimpulan, dan lampiran. |

Review silang diterapkan sejak awal (backend meninjau kode agen, ketua meninjau
kode frontend, dan seluruh perubahan melewati pemeriksaan `lint`, `typecheck`,
`test`, `build`, serta `smoke`) agar tidak ada bagian sistem yang hanya dipahami
satu orang.

## E.2 Jadwal pengerjaan

| Periode | Tahap | Target dan bukti keluaran |
| --- | --- | --- |
| 7–9 Des 2026 | Administrasi & fondasi awal | Pendaftaran lomba, scaffold Next.js 16 + TypeScript strict, skema 5 koleksi, seed sintetis, dan aturan agen (`AGENTS.md`). |
| 10–16 Des 2026 | Inti agen & penyimpanan produksi | Ekstraksi dengan kutipan wajib, Gerbang 1 & Gerbang 2, migrasi Supabase Postgres (`0001`–`0004`), deploy publik di Vercel, serta perbaikan UX desain baru. |
| 17–23 Des 2026 | Evaluasi model & fitur lanjutan | Perluasan dataset ke 15 transkrip + akurasi tanggal otomatis, penyetelan prompt (evaluasi 17 Des 2026: seluruh metrik `1,000`), migrasi email ke Brevo, fondasi Auth Supabase, ringkasan Senin WIB, ekspor CSV, dan PWA. |
| 24–30 Des 2026 | QA menyeluruh & materi lomba | QA matrix (`docs/qa/qa-matrix.md`), pengujian tambahan, penutupan UI autentikasi/tim/perpanjangan 1–7 hari, penyusunan proposal final, dan desain poster `1080 × 1350 px`. |
| 31 Des–3 Jan 2027 | Pematangan & latihan | Audit aksesibilitas, pembersihan data demo, uji seluruh tautan dalam mode incognito, dan latihan tanya jawab (`docs/15`). |
| 4–6 Jan 2027 | Rekaman video & pengumpulan | Rekaman video demo 150 detik satu take (`docs/21`), verifikasi surat orisinalitas, dan unggah 6 berkas/tautan sebelum 6 Jan 2027 pukul 23.59 WIB. |

## E.3 Risiko utama dan mitigasi

Dua risiko teknis terbesar beserta mitigasi yang diterapkan sejak tahap awal:

1. **Konsistensi penyimpanan produksi.** Berkas JSON lokal tidak aman untuk
   lebih dari satu proses server. Mitigasi: seluruh akses data dipusatkan di
   satu antarmuka (`src/lib/db.ts`) dengan adapter Supabase Postgres untuk
   produksi, migrasi SQL terurut (`0001`–`0005`), indeks unik parsial untuk
   mencegah usulan pending ganda, serta Row Level Security aktif dengan akses
   service role hanya di server.
2. **Ketergantungan model bahasa dan risiko halusinasi.** Layanan model pihak
   ketiga dapat mengalami batas kuota, gangguan, atau menghasilkan komitmen
   fiktif. Mitigasi: rantai fallback `Gemini Flash Lite → Gemini Flash →
   ekstraksi rule-based deterministik`, validasi skema Zod, penjaga kutipan
   `isGrounded()` minimal 20 karakter, `temperature: 0`, serta kewajiban dua
   gerbang persetujuan manusia sebelum tugas aktif atau pesan dikirim.
