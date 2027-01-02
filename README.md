# Louis — agen tindak lanjut rapat

Rapat selesai, notulen dibuat, action item ditulis, lalu tidak ada yang mengerjakan.
Louis mengubah transkrip rapat menjadi tugas yang punya pemilik dan tenggat, lalu
menagihnya sampai selesai — dan berhenti di gerbang persetujuan manusia sebelum
menghubungi siapa pun.

Dibuat untuk **Tech League 2026, cabang Software Development** (GDG on Campus IPB
University), tema *Agentic Era: Human-AI Collaboration in the Digital Economy*.

**Demo:** https://louis-agent.vercel.app

## Masalah

Di agensi kecil, project manager menulis action item di notulen lalu menagihnya
secara manual. Yang terjadi: sebagian tidak pernah dikerjakan, sebagian dikerjakan
terlambat tanpa ada yang tahu, dan rapat berikutnya mengulang masalah yang sama.
Aplikasi catatan tugas tidak menyelesaikan ini karena tetap butuh manusia untuk
mengingat, menagih, dan menaikkan masalah.

## Fitur utama

- **Ekstraksi dengan kutipan wajib.** Setiap usulan tugas membawa potongan transkrip
  aslinya. Usulan yang kutipannya tidak cocok dibuang sebelum masuk database.
- **Gerbang 1 — review.** Manusia mengubah judul, pemilik, dan tenggat, atau
  membuang usulan. Tidak ada tugas aktif sebelum disetujui.
- **Gerbang 2 — pengingat dan eskalasi.** Louis menyusun pesan, manusia membaca,
  mengedit, lalu menyetujui. Tidak ada email yang terkirim tanpa keputusan manusia.
- **Aturan penagihan deterministik.** Maksimal 2 pengingat per tugas per minggu,
  hanya pada jam kerja, eskalasi setelah 2 hari lewat tenggat dan sudah diingatkan.
- **Tautan bertoken.** Pemilik tugas membuka satu tautan, menandai selesai dengan
  bukti, terhambat, atau minta perpanjangan. Tidak ada parsing balasan email.
- **Jejak agen.** Setiap tool yang dipanggil beserta masukannya ditampilkan di
  halaman rapat, dan setiap aksi tercatat di halaman audit.

## Arsitektur

```mermaid
flowchart LR
  T[Transkrip] --> E[runExtraction]
  E --> M[Model: primer -> fallback]
  M --> G{Pemeriksaan kutipan}
  E --> R[Aturan: pemilik, kalender, tugas berulang]
  G --> D[Draft tugas]
  R --> D
  D --> H1[Gerbang 1: manusia]
  H1 --> A[Tugas aktif]
  A --> C[Cron: penjadwal]
  C --> H2[Gerbang 2: manusia]
  H2 --> N[Email / inbox]
  N --> L[Tautan bertoken]
  L --> S[Status: selesai / terhambat / perpanjangan]
```

Dokumen lengkap ada di folder `docs/` (lihat indeks di bawah).

### Tampilan

Dasbor:

![Dasbor](docs/screenshots/dasbor.png)

Jejak agen dan gerbang 1:

![Jejak agen](docs/screenshots/jejak-agen.png)

Gerbang 2 — persetujuan sebelum pengiriman:

![Persetujuan](docs/screenshots/persetujuan.png)

Halaman anggota (lewat tautan bertoken):

![Halaman anggota](docs/screenshots/anggota.png)

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript strict
- Tailwind CSS 4
- Zod untuk validasi keluaran model
- Vercel AI SDK + Gemini (`@ai-sdk/google`), dengan fallback rule-based
- Vitest
- Penyimpanan: Supabase (Postgres) untuk produksi; berkas JSON lokal sebagai
  fallback saat env Supabase kosong. Keduanya di balik `src/lib/db.ts`.

## Prasyarat

- Node.js 22.12 atau lebih baru (diuji pada Node 22.23)
- npm
- Opsional: `GEMINI_API_KEY` untuk ekstraksi dengan model. Tanpa kunci ini aplikasi
  tetap berjalan memakai ekstraksi rule-based.

## Environment variables

Lihat `.env.example`.

| Variabel | Wajib | Fungsi |
| --- | --- | --- |
| `GEMINI_API_KEY` | tidak | Mengaktifkan ekstraksi dengan model |
| `SUPABASE_URL` | tidak | Mengaktifkan penyimpanan Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | tidak | Kunci service role, hanya di server |
| `NEXT_PUBLIC_SUPABASE_URL` | tidak | URL proyek Supabase untuk login klien/SSR |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | tidak | Mengaktifkan login Supabase Auth (kosong = mode demo terbuka) |
| `DEMO_PM_EMAIL` | tidak | Email akun PM uji juri yang ditampilkan di `/login` dan dibuat lewat `npm run setup:auth` |
| `DEMO_PM_PASSWORD` | tidak | Kata sandi akun PM uji juri (minimal 6 karakter, disiapkan lewat `npm run setup:auth`) |
| `GEMINI_MODEL_PRIMARY` | tidak | Model pertama pada rantai fallback |
| `GEMINI_MODEL_FALLBACK` | tidak | Model kedua |
| `BREVO_API_KEY` | tidak | Mengirim email sungguhan |
| `BREVO_FROM` | tidak | Alamat pengirim |
| `NEXT_PUBLIC_SITE_URL` | produksi | Alamat publik untuk tautan tugas di email/inbox |
| `TOKEN_SECRET` | produksi | Menandatangani tautan tugas; wajib nilai rahasia |
| `CRON_SECRET` | tidak | Melindungi `/api/cron/remind` |
| `LOUIS_DB_FILE` | tidak | Lokasi berkas data |

## Menjalankan

```bash
npm ci
cp .env.example .env.local   # opsional, isi kunci bila punya
npm run dev
```

Buka `http://localhost:3000`. Data demo ditanam otomatis pada request pertama.

Untuk memakai Supabase (disarankan sebelum deploy):

1. Buat proyek Supabase, lalu jalankan semua berkas `supabase/migrations/*.sql`
   berurutan di SQL Editor. `0001_init.sql` idempoten; jalankan ulang setelah
   update skema untuk menambahkan constraint baru ke database lama.
2. Isi `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` di `.env.local`.
3. Buka aplikasi sekali; seed demo ditanam otomatis saat tabel `people` kosong.

Tanpa dua variabel itu, aplikasi memakai `.data/db.json`.

Perintah lain:

```bash
npm run lint      # eslint
npm test          # unit test
npm run typecheck # TypeScript
npm run build     # build produksi
npm run seed       # hapus data demo, lalu mulai ulang server
npm run setup:auth # verifikasi Supabase Auth dan buat/perbarui akun uji juri (DEMO_PM_*)
npm run smoke      # cek route utama (server harus berjalan)
npm run shots     # ambil tangkapan layar ke docs/screenshots
```

## Contoh penggunaan

1. Buka **Rapat baru**, tempel transkrip, simpan.
2. Tekan **Jalankan Louis**. Halaman rapat menampilkan jejak agen dan daftar usulan
   dengan kutipan sumber serta skor keyakinan.
3. Ubah pemilik atau tenggat bila perlu, hilangkan centang untuk membuang, lalu
   **Setujui & aktifkan**.
4. Buka **Persetujuan**, tekan **Jalankan penjadwal** (centang *abaikan jam kerja*
   bila sedang di luar 09.00–17.00). Muncul usulan pengingat/eskalasi.
5. Baca, edit bila perlu, lalu **Setujui & kirim**. Tanpa `BREVO_API_KEY`,
   pengiriman dicatat di audit dan halaman Persetujuan.
6. Buka **Tugas**, tekan **Buka tautan anggota** pada tugas terbuka, lalu tandai
   selesai dengan bukti. Tugas ditutup dan muncul di audit.

## Akun demo

Tidak ada login pada versi ini. Pengguna yang dicatat sebagai pengambil keputusan
ada di `src/lib/session.ts` (Dinda Pratiwi, project manager). Semua data sintetis:
empat orang, tiga rapat, sembilan tugas dengan berbagai status.

## Pengujian

`npm test` mencakup aturan penagihan (jam kerja, batas mingguan, eskalasi),
pemeriksaan kutipan, ekstraksi rule-based, deteksi tugas berulang, penjadwal, dan
tanda tangan tautan tugas.

Dataset uji ekstraksi ada di `data/eval/` (10 transkrip sintetis + label).
Cara mengevaluasi dan metriknya ada di `docs/16`.

## Dokumentasi

| Dokumen | Isi |
| --- | --- |
| `00 Handover` | Status, keputusan, risiko, langkah berikutnya |
| `01 Design Doc` | Masalah, prinsip, lingkup, ukuran keberhasilan |
| `02 PRD` | Kebutuhan fungsional dan non-fungsional, kriteria penerimaan |
| `03 Arsitektur Sistem` | Komponen, alur permintaan, deployment, keamanan |
| `04 Fitur & Alur Pengguna` | Layar, status tugas, alur PM dan anggota |
| `05 Desain AI` | Pembagian tugas model/kode, prompt, kontrak keluaran, aturan keyakinan |
| `06 Data & Database` | Skema penyimpanan dan jalur pindah ke Postgres |
| `07 API Spec` | Server action, route penjadwal, kode kesalahan |
| `08 UI-UX` | Prinsip, tata letak, token desain, aksesibilitas |
| `09 Timeline` | Peran dan jadwal sampai 6 Januari |
| `10 Deliverables` | Enam berkas/tautan dan checklist format |
| `11 Risiko & Mitigasi` | Risiko teknis, produk, kompetisi |
| `12 Referensi` | Library, lisensi, sumber data |
| `13 Implementation Plan` | Status per fase, urutan kalau waktu menyempit |
| `14 Struktur Kode` | Peta folder dan aturan penempatan |
| `15 Q&A & Demo` | Pertanyaan juri dan rencana demo |
| `16 Evaluasi Model` | Dataset, metrik, dan hasil evaluasi |
| `17 Audit Revisions` | Temuan dan perbaikan, termasuk utang teknis |
| `18 Feature Sprint` | Backlog setelah kompetisi |
| `19 Aturan Penagihan` | Katalog aturan penagihan dan test-nya |
| `20 Proposal Lomba` | Kerangka proposal sesuai guidebook |
| `21 Naskah Video Demo` | Skrip 150 detik, satu take |

## Batasan yang diakui

- Penyimpanan Supabase (sudah teruji pada proyek nyata dan live di produksi)
  masih menulis seluruh snapshot, belum atomik per perubahan.
- Belum ada autentikasi; identitas pengambil keputusan masih tetap.
- Transkripsi audio belum ada — input berupa teks.
- Tanpa `BREVO_API_KEY`, email tidak benar-benar terkirim.
- Kalender hanya memeriksa akhir pekan, belum hari libur nasional.

## Lisensi & kredit

MIT. Seluruh kode, aturan, dan desain pada proyek ini dibuat untuk Tech League
2026. Dependensi pihak ketiga memakai lisensi masing-masing (lihat
`docs/12`).
