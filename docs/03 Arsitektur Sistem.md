# 03 Arsitektur Sistem

## Komponen

- **Browser** — Next.js client components untuk form dan daftar; tidak ada state
  global, semua data dari server component.
- **Server (Next.js App Router)** — server actions untuk semua mutasi,
  `src/lib/db.ts` untuk baca/tulis, `src/features/*` untuk logika domain.
- **Lapisan AI** — `src/lib/ai/*`: skema Zod, rantai model, aturan fallback,
  pemeriksaan kutipan.
- **Penjadwal** — `/api/cron/remind` dipanggil cron harian; hanya membuat usulan.
- **Email** — Brevo opsional lewat `src/lib/email.ts`.
- **Penyimpanan** — Supabase (Postgres) bila `SUPABASE_URL` dan
  `SUPABASE_SERVICE_ROLE_KEY` diisi; berkas JSON lokal sebagai fallback untuk
  pengembangan dan demo offline. Keduanya di balik satu modul `src/lib/db.ts`.
- **Workspace** — setiap orang yang mendaftar bisa membuat workspace sendiri
  dan menjadi PM; `getDb(workspaceId)` / `mutate(fn, workspaceId)` di
  `src/lib/db.ts` + `src/lib/tenancy.ts` memfilter people, meetings, tasks,
  events, dan approvals per workspace. Semua halaman pengelola wajib login;
  `/t/[token]` tetap terbuka dengan token HMAC.

## Diagram

```mermaid
flowchart TB
  subgraph Browser
    PM[Dashboard PM]
    MB[Halaman anggota /t/token]
  end
  subgraph Next[Next.js di Vercel]
    SA[Server actions]
    EX[runExtraction]
    PO[policy + chase]
    CRON[/api/cron/remind/]
    DB[(db.json)]
    MAIL[email.ts]
  end
  GEM[Gemini Flash Lite / Flash]
  RES[Brevo]

  PM --> SA --> EX
  EX --> GEM
  EX --> DB
  PO --> DB
  CRON --> PO
  SA --> DB
  SA --> MAIL --> RES
  MB --> SA
```

## Alur permintaan: ekstraksi

1. PM mengirim form; `createMeetingAction` menyimpan rapat berstatus `drafted`.
2. Halaman rapat menampilkan tombol; `extractMeetingAction` memanggil
   `runExtraction`.
3. `runExtraction` memanggil model (primer lalu fallback). Tanpa kunci API atau
   bila semua model gagal, `extractFallback` mengambil alih.
4. Setiap usulan divalidasi Zod, lalu diperiksa `isGrounded`.
5. Usulan yang lolos dicocokkan ke direktori orang, diperiksa tanggalnya, dan
   dibandingkan dengan tugas terbuka untuk mendeteksi pengulangan.
6. Hasil disimpan sebagai tugas berstatus `draft`; trace disimpan di rapat.
7. PM menyetujui; status berubah menjadi `assigned` (atau `unassigned` bila tanpa
   pemilik).

## Alur permintaan: penagihan

1. Cron Vercel memanggil `/api/cron/remind` dengan header
   `Authorization: Bearer <CRON_SECRET>`.
2. `runChase` memeriksa jam kerja, lalu setiap tugas: status, tenggat, jumlah
   pengingat 7 hari terakhir, dan apakah sudah ada usulan yang menunggu.
3. Untuk setiap keputusan, dibuat baris `approvals` berstatus `pending` dan satu
   kejadian audit. Tidak ada email.
4. PM membuka `/approvals`, mengedit bila perlu, menyetujui.
5. `decideApproval` mengirim email (bila Brevo aktif), memperbarui status tugas,
   dan mencatat kejadian.

## Penyimpanan

Dua adapter di balik satu antarmuka (`src/lib/db.ts`):

- `src/lib/db/supabase-store.ts` — Postgres Supabase, tabel sungguhan, dipakai
  bila `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` tersedia.
- `src/lib/db/file-store.ts` — berkas JSON, dipakai untuk pengembangan lokal,
  test, dan demo offline.

Keduanya menyediakan `get()`, `save()`, dan `reset()`. `mutate(fn)` di
`src/lib/db.ts` menyerialkan penulisan; `fn` menerima objek `Db` berbentuk sama
apa pun backend-nya, sehingga fitur tidak berubah.

Batas yang diakui: `save()` pada adapter Supabase menulis seluruh snapshot
(upsert semua baris, hapus yang hilang) dan tidak atomik. Cukup untuk puluhan
baris dan satu penulis. Pecah menjadi repository per tabel saat data membesar —
catatan `shortcut:` ada di kode.

## Deployment

- URL produksi: https://louis-agent.vercel.app. Lokal dan CI memakai Node 22.x
  (`engines`). Setelan proyek Vercel masih 26.x dan build berjalan normal; untuk
  menyamakan, ubah di Project Settings → Build & Development → Node.js Version.
- Vercel, region Singapura.
- Variabel lingkungan: lihat `.env.example`. `NEXT_PUBLIC_SITE_URL` wajib
  menunjuk domain publik agar tautan tugas di email tidak mengarah ke localhost.
- Supabase: jalankan semua berkas `supabase/migrations/*.sql` berurutan di SQL
  Editor. Seed demo ditanam otomatis saat tabel `people` masih kosong.
- Cron harian dijadwalkan `vercel.json` (`0 9 * * *` UTC = 16.00 WIB) dan
  memanggil route penjadwal dengan `CRON_SECRET`; produksi menolak bila secret
  kosong.

## Keamanan

- Semua mutasi lewat server action; tidak ada endpoint tulis publik kecuali
  halaman bertoken.
- Token tugas: HMAC-SHA256 atas id tugas, dipotong 32 karakter base64url. Token
  yang diubah ditolak; tidak ada token yang bisa mengubah tugas lain.
- `TOKEN_SECRET` wajib berisi nilai rahasia di produksi. Nilai kosong atau
  placeholder (`dev-only-secret`, `ganti-di-produksi`) ditolak saat
  menandatangani tautan, sehingga deploy yang lupa mengisi env gagal keras.
- Tidak ada PII pada data demo. Semua nama, email, dan transkrip sintetis.
- Tidak ada rahasia di client; `GEMINI_API_KEY` hanya dibaca di server.
