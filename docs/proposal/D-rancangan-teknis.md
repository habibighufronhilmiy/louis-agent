# Draf bagian D — Rancangan Teknis

Untuk ditempel ke proposal (bagian D), maksimal ±2,5 halaman. Angka yang belum
tersedia ditandai `[isi dari docs/16]`; jangan diganti dengan karangan.

## D.1 Arsitektur sistem

Louis adalah aplikasi web Next.js yang berjalan di Vercel, dengan Postgres
(Supabase) sebagai penyimpanan produksi. Ada tiga aktor: project manager,
anggota tim, dan agen.

```mermaid
flowchart TB
  subgraph Klien
    PM[Dashboard PM]
    MB[Halaman anggota /t/token]
  end
  subgraph Server[Next.js di Vercel]
    SA[Server actions]
    EX[runExtraction]
    PO[policy + chase]
    CRON[/api/cron/remind]
    DB[(Supabase Postgres)]
    MAIL[notify.email]
  end
  GEM[Gemini Flash Lite / Flash]
  RES[Resend]

  PM --> SA --> EX
  EX -->|tool call| GEM
  EX -->|kutipan wajib| DB
  PO --> DB
  CRON --> PO
  SA --> DB
  SA --> MAIL --> RES
  MB --> SA
```

Pemisahan tanggung jawab: model hanya menyaring komitmen dari teks. Semua
keputusan lain (tanggal, pemilik, kapan menagih, kapan berhenti) adalah kode
deterministik yang dapat diuji.

## D.2 Alur pengguna dan interaksi agen

```
Transkrip
  │  runExtraction: model -> Zod -> pemeriksaan kutipan
  ▼
Draft tugas ──gate 1 (manusia)──► Tugas aktif
                                    │
                          cron harian (kode)
                                    ▼
                        Usulan pengingat / eskalasi
                                    │
                          gate 2 (manusia)
                                    ▼
                  Email + tautan bertoken
                                    │
                  selesai / terhambat / perpanjangan
                                    ▼
                              Audit
```

Gate 1: manusia mengubah judul, pemilik, dan tenggat, atau membuang usulan.
Gate 2: manusia membaca, mengedit, lalu menyetujui pesan keluar. Tidak ada pesan
terkirim otomatis.

Status tugas:

```
draft → assigned → nudged → escalated → done
              ↘ blocked → escalated
```

Keterlambatan dihitung dari tenggat, bukan status tersimpan.

## D.3 Spesifikasi integrasi AI

- **Model:** Gemini Flash Lite (primer) → Gemini Flash (fallback), id model dari
  environment variable. Timeout 20 detik per model.
- **Fallback non-AI:** ekstraksi rule-based (pola kata kerja, nama, tanggal).
  Aktif saat kunci API tidak ada atau semua model gagal. Keyakinan dibatasi 0,7.
- **Tool yang dipanggil:** `transcript.extract_tasks`, `people.search`,
  `calendar.check`, `tasks.similar`, `notify.email`, `schedule.reminder`,
  `audit.log`.
- **Kontrak keluaran:** JSON `{ tasks: [{ title, owner_name, due_date, priority,
  quote, confidence }] }`, divalidasi Zod. `due_date` harus `YYYY-MM-DD` atau
  null; `confidence` 0–1.
- **Penjaga anti-halusinasi:** setiap usulan wajib membawa `quote`; kutipan harus
  potongan persis transkrip (minimal 20 karakter setelah normalisasi). Usulan
  yang gagal dibuang sebelum masuk database.
- **Ambang keyakinan:** di bawah 0,6 diberi tanda peringatan dan tidak boleh
  disetujui massal.
- **Privasi:** transkrip dikirim ke model pihak ketiga; untuk kompetisi seluruh
  data sintetis. Untuk penggunaan nyata diperlukan persetujuan peserta dan
  penyaringan nama.

Hasil evaluasi pada 15 transkrip sintetis (26 tugas berlabel): presisi **1,000**,
recall **1,000**, akurasi pemilik **1,000**, akurasi tanggal **1,000**, kutipan
sah **1,000** (tidak ada usulan tanpa kutipan yang cocok). Perbaikan prompt
setelah run 8 Des 2026 (pemilik tak dikenal tetap diusulkan dengan pemilik
kosong, pemetaan tanggal relatif eksplisit, `temperature: 0`) tercatat di
`docs/16`.

## D.4 Tech stack

| Komponen | Versi | Lisensi |
| --- | --- | --- |
| Next.js | 16.5.1 | MIT |
| React | 19.3.1 | MIT |
| TypeScript | 5.x (strict) | Apache-2.0 |
| Tailwind CSS | 4.3.5 | MIT |
| Zod | 4.6.7 | MIT |
| Vercel AI SDK (`ai`) | 7.1.1 | Apache-2.0 |
| `@ai-sdk/google` | 4.0.133 | Apache-2.0 |
| `@supabase/supabase-js` | 2.120.0 | MIT |
| Vitest | 5.1.2 | MIT |
| Playwright | 1.65.2 | Apache-2.0 (dokumentasi) |

Penyimpanan: Supabase Postgres, lima tabel (`people`, `meetings`, `tasks`,
`events`, `approvals`), indeks unik parsial untuk mencegah usulan pending ganda,
RLS aktif, akses hanya lewat service role di server.

## D.5 Batasan teknis yang diakui

1. Ekstraksi belum diuji pada transkrip rapat nyata berskala besar; dataset uji
   masih sintetis (`data/eval`, 15 kasus).
2. Jam kerja dan tanggal penjadwal dihitung dalam `Asia/Jakarta`; jadwal Vercel
   `09.00 UTC` = 16.00 WIB.
3. Penyimpanan Supabase menulis seluruh snapshot dan belum atomik per perubahan;
   batas praktisnya puluhan baris dengan satu penulis.
4. Belum ada autentikasi; identitas pengambil keputusan masih tetap.
5. Transkripsi audio belum ada; masukan berupa teks.

Setiap batasan di atas disertai rencana penyelesaian di `docs/13` dan `docs/18`.
