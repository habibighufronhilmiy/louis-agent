# 00 Handover

## Status (8 Desember 2026)

- Repo: https://github.com/habibighufronhilmiy/louis-agent
- Scaffold selesai dan berjalan lokal: 8 route, semua check hijau. Jumlah test
  sengaja tidak dicatat di sini; lihat status CI agar tidak usang.
- Aplikasi live di https://louis-agent.vercel.app (8 Des 2026). Env produksi
  terpasang: Supabase prod, Gemini, `TOKEN_SECRET`, `NEXT_PUBLIC_SITE_URL`,
  `CRON_SECRET`. Cron dengan Bearer balas 200 dan mengusulkan 4 pengingat; tanpa
  auth 401. Halaman anggota dengan token produksi balas 200.
- `GEMINI_API_KEY` sudah diisi dan evaluasi model sudah dijalankan (8 Des 2026):
  presisi 0,941, recall 0,941, kutipan sah 1,000 pada 10 transkrip sintetis;
  rincian di `docs/16`.
- Penyimpanan: adapter Supabase (tabel penuh + RLS) dipakai sebagai jalur
  produksi; berkas JSON tetap untuk lokal. Jalur Supabase sudah diuji pada
  proyek nyata (8 Des 2026): migrasi, seed, CRUD, cron, gerbang 2, halaman
  token, dan reset berjalan.
- Migrasi produksi `0002`, `0003`, dan `events_type_check` sudah diterapkan
  (9 Des 2026). `npm run check:db` membaca 4 people / 3 meetings / 9 tasks /
  24 events / 3 approvals.
- Autentikasi belum ada; pengambil keputusan tetap di `src/lib/session.ts`.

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
- Email: Resend opsional. Tanpa kunci, keputusan tetap tercatat di audit dan
  inbox aplikasi.
- Branch protection aktif di `main` dan `dev`: wajib PR, wajib check `verify`,
  tanpa force push, tanpa hapus branch. Admin masih bisa bypass (disengaja agar
  tidak terkunci saat tenggat).
- Pola teknis: rantai model dengan fallback deterministik, validasi keluaran
  dengan Zod, gerbang manusia, dan pengujian unit untuk setiap aturan.

## Risiko terbuka

- Penyimpanan JSON lokal tidak aman untuk lebih dari satu instance (produksi
  sudah memakai Supabase, tetapi masih menulis seluruh snapshot).
- Belum ada autentikasi dan otorisasi per peran.
- Evaluasi model baru diuji pada transkrip sintetis (`docs/16`); kasus nama
  ambigu masih perlu diperbaiki dan belum diuji pada transkrip nyata.
- Tenggat kompetisi 6 Januari 2027; proposal, poster, dan video belum dibuat.

## Langkah berikutnya

1. Evaluasi model sudah dijalankan dan tercatat di `docs/16`; sisa: perluas
   dataset uji dan perbaiki kasus nama ambigu.
2. Deploy produksi sudah berjalan di https://louis-agent.vercel.app dengan env
   Supabase terpasang; sisa: uji interaksi UI (setujui pengingat) langsung dari
   URL publik.
3. Susun proposal (kerangka di `docs/20`), poster, dan rekam video (`docs/21`).
4. Latihan tanya jawab memakai `docs/15`.
5. Opsional Bryant, dikerjakan nanti: uji 50/200 ke Supabase disposable;
   store parity test file vs Supabase; B-03 optimasi hitung pengingat
   (`last_nudge_at` + index); rate limit ekstraksi dan retensi transkrip 90
   hari (pasca-lomba).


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
  `assigned` (atau `approved` bila tanpa pemilik) sebelum constraint diganti.
  Keterlambatan tetap diturunkan dari tanggal. Perhitungan hari terlambat untuk
  email eskalasi kini memakai kalender yang sama dengan `decide`; `dueEndOfDay`
  dihapus. Test regresi di `tests/agent/chase.test.ts`. Lint, typecheck, test,
  dan build hijau.
- 2026-12-08: jam kerja penjadwal dihitung di `Asia/Jakarta` lewat
  `Intl.DateTimeFormat`, bukan `Date.getHours()` server. Perhitungan hari
  terlambat (`lateDaysFor`) juga memakai tanggal `Asia/Jakarta`, bukan komponen
  tanggal server. Test memakai instan UTC, termasuk dini hari WIB, agar hasilnya
  sama di mesin lokal dan CI. Lint, typecheck, test, dan build hijau.
- 2026-12-08: status tugas tanpa pemilik diganti dari `approved` menjadi
  `unassigned`; migrasi `0003` memperbarui data lama dan constraint
  `tasks_status_check`. Test gerbang 1 di `tests/meetings/unassigned.test.ts`.
- 2026-12-08: `events.type` sekarang dibatasi `events_type_check` yang
  mencerminkan `EVENT_TYPES`; migrasi juga menambahkan constraint ke database
  lama secara idempoten. Test skema di `tests/db/schema.test.ts`. Lint,
  typecheck, test, dan build hijau.
- 2026-12-08: uji beban ringan 50 tugas / 200 kejadian dijalankan lewat
  `tests/load/store.test.ts` (file store): save+read 8 ms, chase 2 ms, total
  12 ms di mesin lokal. Jalur Supabase tetap memakai smoke test volume demo.
  Lint, typecheck, test, dan build hijau.
  Lint, typecheck, test, dan build hijau.
- 2026-12-09: migrasi produksi Supabase dijalankan berurutan `0001`, `0002`,
  lalu `0003`. Probe `approved`, `overdue`, dan tipe event asing ditolak
  `23514`; data probe dihapus. `npm run check:db` hijau.
