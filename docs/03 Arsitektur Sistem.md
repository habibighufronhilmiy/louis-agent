# 03 Arsitektur Sistem

## Komponen

- **Browser** — Next.js client components untuk form dan daftar; tidak ada state
  global, semua data dari server component.
- **Server (Next.js App Router)** — server actions untuk semua mutasi,
  `src/lib/db.ts` untuk baca/tulis, `src/features/*` untuk logika domain.
- **Lapisan AI** — `src/lib/ai/*`: skema Zod, rantai model, aturan fallback,
  pemeriksaan kutipan.
- **Penjadwal** — `/api/cron/remind` dipanggil cron harian; hanya membuat usulan.
- **Email** — Resend opsional lewat `src/lib/email.ts`.
- **Penyimpanan** — berkas JSON tunggal (`.data/db.json`) dengan penulisan
  berurutan dan cache proses.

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
  RES[Resend]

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
7. PM menyetujui; status berubah menjadi `assigned` (atau `approved` bila tanpa
   pemilik).

## Alur permintaan: penagihan

1. Cron memanggil `/api/cron/remind` (header `x-cron-secret` bila diisi).
2. `runChase` memeriksa jam kerja, lalu setiap tugas: status, tenggat, jumlah
   pengingat 7 hari terakhir, dan apakah sudah ada usulan yang menunggu.
3. Untuk setiap keputusan, dibuat baris `approvals` berstatus `pending` dan satu
   kejadian audit. Tidak ada email.
4. PM membuka `/approvals`, mengedit bila perlu, menyetujui.
5. `decideApproval` mengirim email (bila Resend aktif), memperbarui status tugas,
   dan mencatat kejadian.

## Penyimpanan

Satu berkas JSON dengan lima koleksi: `people`, `meetings`, `tasks`, `events`,
`approvals`. Semua akses lewat `src/lib/db.ts`:

- `getDb()` membaca dari cache proses atau berkas.
- `mutate(fn)` menyerialkan penulisan supaya dua request tidak saling menimpa.
- `resetDb()` menanam ulang seed demo.

Batasnya jelas: satu proses, bukan multi-instance. Jalur pindah ke Postgres
hanya menyentuh berkas ini (lihat `docs/06`).

## Deployment

- Vercel, region Singapura.
- Variabel lingkungan: lihat `.env.example`.
- Cron harian memanggil route penjadwal dengan `CRON_SECRET`.
- Penyimpanan berkas tidak persisten di Vercel; sebelum deploy publik, ganti ke
  Postgres/Supabase. Ini keputusan yang harus diambil sebelum 6 Januari.

## Keamanan

- Semua mutasi lewat server action; tidak ada endpoint tulis publik kecuali
  halaman bertoken.
- Token tugas: HMAC-SHA256 atas id tugas, dipotong 32 karakter base64url. Token
  yang diubah ditolak; tidak ada token yang bisa mengubah tugas lain.
- Tidak ada PII pada data demo. Semua nama, email, dan transkrip sintetis.
- Tidak ada rahasia di client; `GEMINI_API_KEY` hanya dibaca di server.
