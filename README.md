# Louis

Rapat selesai, notulen dibuat, action item ditulis, lalu tidak ada yang mengerjakan.
Louis mencatat rapat langsung, meringkasnya, mengubah transkrip menjadi tugas yang
punya pemilik dan tenggat, lalu menagihnya sampai selesai — dan berhenti di gerbang
persetujuan manusia sebelum menghubungi siapa pun.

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

- **Catat rapat langsung + ringkasan otomatis.** Semua anggota workspace membuka
  `/meetings/[id]/catat`, memilih mikrofon (wajib speaker) atau audio tab rapat
  online (Chrome/Edge desktop). Audio dialirkan ke **Gemini Transcribe Live 1**
  lewat token efemeral dari server, transkrip muncul langsung dan bisa diedit,
  lalu disimpan bersama ringkasan otomatis (Gemini + fallback deterministik).
  Tersedia fallback Web Speech API untuk mikrofon dan input manual.
- **Ekstraksi dengan kutipan wajib.** Setiap usulan tugas membawa potongan transkrip
  aslinya. Usulan yang kutipannya tidak cocok dibuang sebelum masuk database.
- **Gerbang 1 — review.** Manusia mengubah judul, pemilik, dan tenggat, atau
  membuang usulan. Tidak ada tugas aktif sebelum disetujui.
- **Gerbang 2 — pengingat dan eskalasi.** Louis menyusun pesan, manusia membaca,
  mengedit, lalu menyetujui. Tidak ada email yang terkirim tanpa keputusan manusia.
- **Aturan penagihan deterministik.** Maksimal 2 pengingat per tugas per minggu,
  hanya pada jam kerja, eskalasi setelah 2 hari lewat tenggat dan sudah diingatkan.
- **Tautan bertoken.** Pemilik tugas membuka satu tautan, menandai selesai dengan
  bukti, terhambat, atau minta perpanjangan 1–7 hari. Tidak ada parsing balasan email.
- **Workspace self-serve.** Login dengan Google atau email/password; pengguna baru
  membuat workspace sendiri di `/onboarding` dan langsung menjadi PM. Semua data
  (tim, rapat, tugas, persetujuan, audit) terisolasi per workspace.
- **Akun lengkap.** Lupa/reset kata sandi, undangan anggota bertoken
  (`/invite/<token>`) dengan status pengiriman, serta `/settings` untuk mengganti
  nama atau menghapus workspace.
- **Rapat online.** Ruang Jitsi Meet publik, undangan email Brevo berisi jadwal +
  tautan + berkas kalender `.ics`.
- **Operasional.** Ringkasan mingguan otomatis Senin WIB, ekspor CSV aman formula
  injection, filter audit, PWA, error/loading boundary, dan jejak agen.

## Arsitektur

```mermaid
flowchart LR
  AU[Audio rapat: mikrofon / audio tab] --> ST[Gemini Transcribe Live 1]
  ST --> T[Transkrip + ringkasan]
  T --> E[runExtraction]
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
- Vercel AI SDK + Gemini (`@ai-sdk/google`): ekstraksi & ringkasan dengan fallback
  rule-based; Gemini Transcribe Live 1 untuk transkripsi langsung
- Supabase (Postgres + Auth) untuk produksi; berkas JSON lokal sebagai fallback
  saat env Supabase kosong. Keduanya di balik `src/lib/db.ts`.
- Brevo untuk email transaksional dan Supabase SMTP
- Jitsi Meet publik untuk ruang rapat online
- Vitest

## Prasyarat

- Node.js 22.12 atau lebih baru (diuji pada Node 22.23)
- npm
- Opsional: `GEMINI_API_KEY` untuk ekstraksi model, ringkasan, dan transkripsi
  langsung. Tanpa kunci ini aplikasi tetap berjalan dengan ekstraksi rule-based,
  ringkasan fallback, dan input transkrip manual.

## Environment variables

Lihat `.env.example`.

| Variabel | Wajib | Fungsi |
| --- | --- | --- |
| `GEMINI_API_KEY` | tidak | Mengaktifkan ekstraksi, ringkasan, dan transkripsi langsung dengan Gemini |
| `GEMINI_MODEL_PRIMARY` | tidak | Model pertama pada rantai fallback (default `gemini-3.5-flash-lite`) |
| `GEMINI_MODEL_FALLBACK` | tidak | Model kedua (default `gemini-3.5-flash`) |
| `GEMINI_TRANSCRIBE_MODEL` | tidak | Model transkripsi langsung (default `gemini-transcribe-live-1`) |
| `SUPABASE_URL` | tidak | Mengaktifkan penyimpanan Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | tidak | Kunci service role, hanya di server |
| `NEXT_PUBLIC_SUPABASE_URL` | tidak | URL proyek Supabase untuk login klien/SSR |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | tidak | Mengaktifkan login Supabase Auth (kosong = mode demo terbuka) |
| `DEMO_PM_EMAIL` | tidak | Email akun PM uji juri yang ditampilkan di `/login` dan dibuat lewat `npm run setup:auth` |
| `DEMO_PM_PASSWORD` | tidak | Kata sandi akun PM uji juri (minimal 6 karakter, disiapkan lewat `npm run setup:auth`) |
| `BREVO_API_KEY` | tidak | Mengirim email sungguhan (undangan, pengingat, undangan rapat online) |
| `BREVO_FROM` | tidak | Alamat pengirim |
| `NEXT_PUBLIC_SITE_URL` | produksi | Alamat publik untuk tautan tugas, undangan, dan callback auth |
| `TOKEN_SECRET` | produksi | Menandatangani tautan tugas dan undangan; wajib nilai rahasia |
| `CRON_SECRET` | tidak | Melindungi `/api/cron/remind` |
| `DIGEST_EMAIL` | tidak | Penerima ringkasan mingguan Senin WIB |
| `LOUIS_DB_FILE` | tidak | Lokasi berkas data JSON |
| `LOUIS_STORE` | tidak | Set `file` untuk memaksa JSON (mis. pengujian lokal tanpa menyentuh Supabase) |

## Menjalankan

```bash
npm ci
cp .env.example .env.local   # opsional, isi kunci bila punya
npm run dev
```

Buka `http://localhost:3000`. Data demo ditanam otomatis pada request pertama.

Untuk memakai Supabase (disarankan sebelum deploy):

1. Buat proyek Supabase, lalu jalankan semua berkas `supabase/migrations/*.sql`
   berurutan di SQL Editor (`0001`–`0009`). `0001_init.sql` idempoten; jalankan
   ulang setelah update skema untuk menambahkan constraint baru ke database lama.
2. Isi `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` di `.env.local`.
3. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` untuk
   mengaktifkan login Google + email/password (aktifkan provider di dashboard
   Supabase; isi SMTP Brevo agar email reset/konfirmasi sampai ke pengguna).
4. Buka aplikasi sekali; seed demo ditanam otomatis saat tabel `people` kosong.

Tanpa dua variabel `SUPABASE_*`, aplikasi memakai `.data/db.json`. Untuk pengujian
lokal dengan kredensial Supabase tetap di `.env.local`, set `LOUIS_STORE=file`.

Perintah lain:

```bash
npm run lint      # eslint
npm test          # unit test
npm run typecheck # TypeScript
npm run build     # build produksi
npm run seed      # hapus data demo, lalu mulai ulang server
npm run setup:auth # verifikasi Supabase Auth dan buat/perbarui akun uji juri (DEMO_PM_*)
npm run smoke     # cek route utama (server harus berjalan)
npm run shots     # ambil tangkapan layar ke docs/screenshots
```

## Contoh penggunaan

1. Buka `/login`, masuk dengan Google atau email/password (akun uji juri tertera
   di halaman login). Pengguna baru tanpa undangan diarahkan ke `/onboarding`
   untuk membuat workspace dan otomatis menjadi PM.
2. Buat rapat lewat **Rapat baru** (tempel transkrip) atau **Rapat online**
   (Jitsi + undangan Brevo + `.ics`).
3. Untuk mencatat saat rapat berlangsung, buka **Catat rapat langsung** (atau
   tautan **Catat rapat** di `/tasks/mine` untuk anggota), pilih mikrofon/audio
   tab, tekan **Mulai mencatat**, lalu **Stop & selesaikan** dan
   **Simpan, rangkum & jalankan Louis**.
4. Halaman rapat menampilkan ringkasan, jejak agen, dan daftar usulan (**Gerbang
   1**) dengan kutipan sumber serta skor keyakinan. Ubah pemilik/tenggat bila
   perlu, hilangkan centang untuk membuang, lalu **Setujui & aktifkan**.
5. Buka **Persetujuan**, tekan **Jalankan penjadwal** (centang *abaikan jam kerja*
   bila di luar 09.00–17.00). Muncul usulan pengingat/eskalasi; baca, edit, lalu
   **Setujui & kirim**. Tanpa `BREVO_API_KEY`, pengiriman dicatat di audit dan
   halaman Persetujuan.
6. Buka **Tugas**, tekan **Buka tautan anggota** pada tugas terbuka, lalu tandai
   selesai dengan bukti. Tugas ditutup dan muncul di audit.

## Akun demo

Semua data demo sintetis: empat orang, tiga rapat, sembilan tugas dengan berbagai
status. Di produksi, kredensial akun PM uji juri diatur lewat `DEMO_PM_EMAIL` dan
`DEMO_PM_PASSWORD` dan ditampilkan di halaman `/login`. Tanpa env Supabase Auth,
aplikasi berjalan dalam mode demo terbuka sebagai PM demo.

## Pengujian

`npm test` mencakup aturan penagihan (jam kerja, batas mingguan, eskalasi),
pemeriksaan kutipan, ekstraksi rule-based, deteksi tugas berulang, penjadwal,
tanda tangan tautan/undangan, isolasi workspace, auth/role guard, transkripsi dan
ringkasan, serta ekspor CSV. Dataset uji ekstraksi ada di `data/eval/` (15
transkrip sintetis + label); cara mengevaluasi dan metriknya ada di `docs/16`.

## Dokumentasi

| Dokumen | Isi |
| --- | --- |
| `00 Handover` | Status, keputusan, risiko, langkah berikutnya |
| `01 Design Doc` | Masalah, prinsip, lingkup, ukuran keberhasilan |
| `02 PRD` | Kebutuhan fungsional dan non-fungsional, kriteria penerimaan |
| `03 Arsitektur Sistem` | Komponen, alur permintaan, deployment, keamanan |
| `04 Fitur & Alur Pengguna` | Layar, status tugas, alur PM, anggota, catat rapat langsung |
| `05 Desain AI` | Pembagian tugas model/kode, prompt, kontrak keluaran, aturan keyakinan |
| `06 Data & Database` | Skema penyimpanan dan migrasi |
| `07 API Spec` | Server action, route, kode kesalahan |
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
| `22 Buku Panduan Pengujian Tim` | Panduan manual testing tim: akun, skenario, format laporan, troubleshooting (tersedia juga PDF: `docs/22 Buku Panduan Pengujian Tim.pdf`) |

## Batasan yang diakui

- Adaptor Supabase masih menulis seluruh snapshot, belum atomik per entitas.
- Satu email hanya untuk satu workspace; belum ada multi-workspace membership,
  admin perusahaan, atau SSO.
- Pencatatan langsung: audio tab hanya Chrome/Edge desktop; fallback Web Speech
  API hanya untuk mikrofon; belum ada pemisahan pembicara otomatis di mode live;
  sesi Gemini dibatasi 10 menit dan disambung ulang otomatis tiap 9 menit; kuota
  gratis Gemini dipakai bersama. Tanpa `GEMINI_API_KEY`, transkripsi memakai
  fallback browser atau input manual.
- Ruang Jitsi publik bisa dimasuki siapa pun yang punya tautan. Token `/t/*`
  belum punya kedaluwarsa/pencabutan.
- Belum ada rate limit ekstraksi/transkripsi, retensi transkrip 90 hari, atau
  penyamaran PII.
- Tanpa `BREVO_API_KEY`, email tidak benar-benar terkirim.
- Kalender hanya memeriksa akhir pekan, belum hari libur nasional.

## Lisensi & kredit

MIT. Seluruh kode, aturan, dan desain pada proyek ini dibuat untuk Tech League
2026. Dependensi pihak ketiga memakai lisensi masing-masing (lihat `docs/12`).
