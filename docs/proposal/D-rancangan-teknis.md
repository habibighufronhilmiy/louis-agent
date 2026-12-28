# Draf bagian D — Rancangan Teknis

Untuk ditempel ke proposal (bagian D), target ±2,5 halaman (Times New Roman 12,
spasi 1,5). Seluruh metrik evaluasi mengacu pada `docs/16 Evaluasi Model.md` dan
versi pustaka mengacu pada `package.json`; **jangan diganti dengan angka
karangan**.

## D.1 Arsitektur sistem dan penyimpanan

Louis dibangun sebagai aplikasi web monolitik modular berbasis **Next.js 16 (App
Router)** yang dijalankan di Vercel dengan **PostgreSQL (Supabase)** sebagai
penyimpanan produksi. Satu *codebase* melayani tiga aktor dalam dua antarmuka
berbeda: dasbor pengelola untuk *project manager* (PM), halaman tindak lanjut
ringan lewat tautan bertoken (`/t/[token]`) untuk anggota tim maupun atasan
tanpa kewajiban membuat akun, serta penjadwal agen di sisi server.

```mermaid
flowchart TB
  subgraph Klien
    PM["Dashboard PM"]
    MB["Halaman anggota (/t/token)"]
  end
  subgraph Server["Next.js 16 di Vercel"]
    PX["proxy.ts + Supabase Auth"]
    SA["Server actions (actions.ts)"]
    EX["runExtraction"]
    PO["policy + chase + digest"]
    CRON["/api/cron/remind"]
    CSV["/tasks/export"]
    DB[("db.ts: Supabase / JSON")]
    MAIL["email.ts"]
  end
  GEM["Gemini Flash Lite / Flash"]
  BRV["Brevo SMTP API"]

  PM --> PX --> SA
  SA --> EX
  EX -->|"ekstraksi JSON"| GEM
  EX -->|"kutipan wajib >= 20 kar"| DB
  CRON --> PO --> DB
  PO -->|"ringkasan Senin WIB"| MAIL
  SA --> DB
  SA --> MAIL --> BRV
  PM --> CSV --> DB
  MB --> SA
```

Kode diorganisasikan berdasarkan domain fitur dengan arah ketergantungan satu
arah (`src/app` → `src/features` → `src/lib` & `src/components`). Komponen
antarmuka hanya membaca dan merender data, sementara seluruh mutasi wajib
melewati *Server Actions* (`src/app/actions.ts`). Prinsip arsitektur utamanya
adalah **pemisahan tegas antara AI dan aturan bisnis**: model bahasa hanya
dipakai untuk menyaring komitmen dari teks bebas, sedangkan penghitungan
tanggal, pencocokan pemilik, jadwal penagihan, eskalasi, serta penutupan tugas
dijalankan oleh kode deterministik yang diuji secara unit.

Seluruh akses data disatukan di balik modul `src/lib/db.ts` dengan antrean
penulisan berurutan (*serialized write queue* pada `mutate()`) dan dua adapter
berantarmuka identik:

1. **Adapter produksi (`supabase-store.ts`):** menyimpan data pada lima tabel
   relasional (`people`, `meetings`, `tasks`, `events`, `approvals`) yang dijaga
   *check constraint* status serta indeks unik parsial `approvals_pending_unique`
   (`WHERE status = 'pending'`) lengkap dengan pemulihan otomatis saat terjadi
   bentrok penulisan (`23505`).
2. **Adapter lokal (`file-store.ts`):** berkas JSON lokal sebagai jalur
   pengembangan, pengujian terisolasi, dan cadangan demo tanpa jaringan.

Penjadwal harian (`/api/cron/remind`, dijadwalkan `0 9 * * *` UTC atau 16.00 WIB
melalui `vercel.json`) mengevaluasi jam kerja dan keterlambatan secara eksplisit
dalam zona waktu `Asia/Jakarta` (`Intl.DateTimeFormat`). Penjadwal tidak pernah
mengirim pesan pengingat secara langsung, melainkan hanya menulis usulan
`pending` ke Gerbang 2. Khusus setiap hari Senin WIB, endpoint yang sama juga
menjalankan ringkasan mingguan deterministik (`digest.ts`) ke PM aktif dengan
melewati domain `.test`. Pada pengiriman email transaksional melalui **Brevo**
(`src/lib/email.ts`), status tugas baru dimajukan setelah pengiriman berhasil;
bila pengiriman gagal, sistem mencatat kejadian `send_failed` dan mempertahankan
usulan tetap `pending` agar dapat dicoba ulang tanpa kehilangan status.

## D.2 Alur pengguna dan interaksi agen

```
Transkrip rapat
  │  runExtraction: model -> validasi Zod -> isGrounded -> aturan tanggal/pemilik
  ▼
Draft tugas ──Gerbang 1 (review PM)──► Tugas aktif (assigned / unassigned)
                                              │
                                  cron harian / permintaan anggota
                                              ▼
                          Usulan pengingat, eskalasi, atau perpanjangan
                                              │
                                    Gerbang 2 (persetujuan PM)
                                              ▼
                            Email Brevo + tautan bertoken (m / v)
                                              │
                               selesai (+bukti) / terhambat / perpanjangan
                                              ▼
                                        Jejak audit
```

Siklus status tugas mengikuti mesin keadaan berikut (keterlambatan diturunkan
secara dinamis dari selisih tanggal kalender `Asia/Jakarta`, bukan disimpan
sebagai status statis):

```
draft ──(Gerbang 1)──► assigned ──► nudged ──► escalated ──► done (wajib bukti)
  │                       │  └──► blocked ────────▲
  │                       └─────► unassigned (tanpa pemilik, tidak ditagih)
  └──────────────────► dropped
```

Di **Gerbang 1**, PM meninjau setiap draf tugas beserta kutipan sumbernya,
mengubah pemilik atau tenggat, atau membuang usulan yang tidak relevan. Di
**Gerbang 2**, PM meninjau, menyunting subjek/isi pesan pengingat atau eskalasi,
serta menyetujui atau menolak permintaan perpanjangan tenggat dari anggota
sebelum perubahan berlaku.

## D.3 Spesifikasi integrasi AI

- **Rantai model:** `GEMINI_MODEL_PRIMARY` (default `gemini-3.5-flash-lite`) →
  `GEMINI_MODEL_FALLBACK` (default `gemini-3.5-flash`) dengan `temperature: 0`
  dan batas waktu 20 detik per panggilan (`AbortController`).
- **Fallback deterministik non-AI:** `extractFallback()` berbasis pola kata
  kerja komitmen, resolusi pembicara/nama, dan parser tanggal bahasa Indonesia.
  Aktif otomatis saat `GEMINI_API_KEY` kosong atau seluruh model gagal, dengan
  skor keyakinan dibatasi maksimal `0,7`.
- **Langkah jejak agen (*agent trace*):** `transcript.extract_tasks`,
  `people.search`, `calendar.check`, dan `tasks.similar` (kemiripan Jaccard ≥
  `0,5` terhadap tugas terbuka untuk menandai komitmen berulang).
- **Kontrak keluaran & anti-halusinasi:** JSON `{ tasks: [{ title, owner_name,
  due_date, priority, quote, confidence }] }` divalidasi skema `ProposalSchema`
  (Zod), lalu disaring `isGrounded()` yang mewajibkan `quote` cocok persis
  sebagai potongan transkrip minimal 20 karakter setelah normalisasi. Usulan
  yang gagal validasi atau kutipan langsung dibuang sebelum masuk database.
- **Ambang keyakinan:** usulan dengan `confidence < 0,6` diberi penanda
  peringatan dan ditolak di klien maupun server (`gate1.ts`) bila dicoba
  disetujui massal tanpa centang konfirmasi per baris.

Hasil evaluasi pada 15 transkrip sintetis (26 tugas berlabel, 24 tenggat
diharapkan; lihat `docs/16` dan `data/eval/results/hasil-2026-12-17.json`):
presisi **1,000**, recall **1,000**, akurasi pemilik **1,000**, akurasi tanggal
**1,000**, dan kutipan sah **1,000**.

## D.4 Desain keamanan dan kendali akses

Keamanan Louis dirancang berlapis mengikuti prinsip *least privilege* dan
*fail-closed* di lingkungan produksi:

1. **Autentikasi SSR & Otorisasi Peran (`@supabase/ssr`):** mendukung masuk
   dengan Google OAuth maupun Email/Password melalui `/auth/callback` (dilengkapi
   sanitasi path `next` anti-*open redirect*) dan penyegaran kuki sesi pada
   `src/proxy.ts`. Seluruh aksi tulis pengelola di `src/app/actions.ts`
   memverifikasi sesi pengguna aktif berperannya `pm` (`people.role = 'pm'` dan
   `people.active = true`), serta mencatat nama PM yang sedang masuk sebagai
   aktor pada tabel `events`. Saat `NEXT_PUBLIC_SUPABASE_ANON_KEY` tidak diisi,
   sistem menyediakan mode demo terbuka agar alur tetap dapat diuji tanpa akun.
2. **Isolasi Database dengan Row Level Security (RLS):** RLS diaktifkan pada
   seluruh tabel Postgres dan hak akses dicabut sepenuhnya dari peran publik
   (`REVOKE ALL ... FROM anon, authenticated`). Akses penyimpanan hanya terjadi
   di server melalui `SUPABASE_SERVICE_ROLE_KEY` yang tidak pernah diekspos ke
   sisi klien.
3. **Token Tugas HMAC-SHA256 Terpisah Peran (`src/lib/token.ts`):** tautan
   `/t/[token]` ditandatangani dengan HMAC-SHA256 (32 karakter *base64url*) dan
   diverifikasi memakai perbandingan waktu konstan (`timingSafeEqual`). Token
   mengikat ID tugas sekaligus ruang lingkup peran: token `m` (*member*) hanya
   mengizinkan pemilik memperbarui satu tugas terkait, sedangkan token `v`
   (*view*) pada email eskalasi atasan bersifat **hanya-baca** sehingga atasan
   tidak dapat menutup tugas atas nama pemilik. Pada `NODE_ENV=production`,
   `resolveTokenSecret()` menolak nilai rahasia kosong atau *placeholder*.
4. **Proteksi Cron, Sanitasi Ekspor, dan Pembatasan Agen:** `/api/cron/remind`
   mewajibkan `Authorization: Bearer <CRON_SECRET>` dan gagal tertutup di
   produksi bila rahasia belum dipasang (`src/lib/cron-auth.ts`). Endpoint
   unduhan `/tasks/export` menerapkan pelolosan RFC 4180 dan netralisasi awalan
   *CSV formula injection* (`=`, `+`, `-`, `@`, tab, CR). Model AI sendiri tidak
   pernah diberi akses tulis langsung ke database maupun kanal pengiriman email.

## D.5 Tech stack

| Komponen | Versi | Lisensi | Fungsi utama |
| --- | --- | --- | --- |
| Next.js | 16.5.1 | MIT | App Router, Server Components, Server Actions, Proxy |
| React | 19.3.1 | MIT | Antarmuka pengguna |
| TypeScript | 5.x (`strict`) | Apache-2.0 | Keamanan tipe statis |
| Tailwind CSS | 4.3.5 | MIT | Penataan antarmuka |
| Zod | 4.6.7 | MIT | Validasi kontrak keluaran AI |
| Vercel AI SDK (`ai`) | 7.1.1 | Apache-2.0 | Pemanggilan model bahasa |
| `@ai-sdk/google` | 4.0.133 | Apache-2.0 | Integrasi Google Gemini API |
| `@supabase/supabase-js` | 2.120.0 | MIT | Adapter penyimpanan Postgres |
| `@supabase/ssr` | 0.12.7 | MIT | Sesi autentikasi SSR & kuki |
| Brevo HTTP API | v3 | Layanan eksternal | Pengiriman email transaksional (opsional) |
| Vitest & Playwright | 5.1.2 / 1.65.2 | MIT / Apache-2.0 | Pengujian unit/beban & tangkapan layar |

## D.6 Batasan teknis yang diakui

1. Evaluasi ekstraksi saat ini masih berbasis 15 transkrip sintetis (`data/eval`)
   dan belum diuji pada korpus transkrip rapat nyata berskala besar; transkrip
   juga dipotong pada 12.000 karakter per rapat.
2. Penulisan `save()` pada adapter Supabase masih memperbarui seluruh snapshot
   tabel (belum atomik per baris/entitas), sehingga ditujukan untuk beban satu
   tim kecil dengan satu penulis aktif.
3. Autentikasi dan peran `pm`/`member` masih beroperasi dalam satu ruang kerja
   (*single-workspace*), belum mendukung isolasi multi-organisasi (*multi-tenant*)
   per rapat, serta penjaga duplikasi ringkasan mingguan masih disimpan di
   memori proses.
4. Masukan rapat masih berupa teks transkrip (belum mencakup transkripsi audio
   otomatis maupun kalender libur nasional).

Setiap batasan di atas telah dipetakan ke rencana tindak lanjut pada `docs/11`
dan `docs/18`.
