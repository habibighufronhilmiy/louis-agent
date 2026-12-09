# 14 Struktur Kode

```
louis-agent/
├─ src/
│  ├─ app/
│  │  ├─ actions.ts                  # semua server action
│  │  ├─ layout.tsx, globals.css     # kerangka dan token desain
│  │  ├─ page.tsx                    # dasbor
│  │  ├─ meetings/new/page.tsx       # form transkrip
│  │  ├─ meetings/[id]/page.tsx      # jejak agen + gate 1
│  │  ├─ tasks/page.tsx              # daftar tugas + filter
│  │  ├─ approvals/page.tsx          # gate 2 + jalankan penjadwal
│  │  ├─ audit/page.tsx              # kronologi kejadian
│  │  ├─ t/[token]/page.tsx          # halaman anggota
│  │  └─ api/cron/remind/route.ts    # penjadwal
│  ├─ components/
│  │  └─ ui.tsx                      # Card, Chip, Stat, SectionTitle, Empty
│  ├─ features/
│  │  ├─ agent/
│  │  │  ├─ extract.ts               # alur ekstraksi + trace
│  │  │  ├─ policy.ts                # aturan penagihan (murni, diuji)
│  │  │  ├─ chase.ts                 # penjadwal → usulan
│  │  │  └─ messages.ts              # template pesan + tautan
│  │  ├─ meetings/service.ts         # buat rapat, ekstraksi, gate 1
│  │  ├─ approvals/service.ts        # gate 2, kirim, ubah status
│  │  └─ tasks/
│  │     ├─ service.ts               # aksi anggota (selesai/terhambat/perpanjangan)
│  │     └─ view.ts                  # helper tampilan (isOverdue, urutan)
│  └─ lib/
│     ├─ ai/
│     │  ├─ schemas.ts               # kontrak keluaran model
│     │  ├─ router.ts                # rantai model + prompt
│     │  ├─ fallback.ts              # ekstraksi deterministik
│     │  └─ grounding.ts             # pemeriksaan kutipan
│     ├─ db.ts                       # memilih adapter (Supabase atau JSON)
│     ├─ db/
│     │  ├─ supabase-store.ts        # tabel Postgres + RLS
│     │  ├─ file-store.ts            # JSON lokal untuk dev/test
│     │  └─ types.ts                 # antarmuka Store
│     ├─ seed.ts                     # data demo
│     ├─ date.ts                     # tanggal lokal (hindari toISOString)
│     ├─ token.ts                    # HMAC tautan tugas
│     ├─ email.ts                    # Resend
│     ├─ env.ts                      # variabel lingkungan
│     ├─ format.ts                   # label status, format tanggal
│     ├─ ids.ts                      # pembuat id
│     ├─ session.ts                  # pengguna demo (ganti saat ada login)
│     └─ types.ts                    # tipe domain
├─ tests/
│  ├─ agent/                         # policy, chase, extract
│  ├─ ai/                            # grounding, fallback
│  └─ lib/                           # token
├─ scripts/
│  ├─ seed.mjs                       # hapus data demo JSON
│  ├─ screenshots.mjs                # tangkapan layar dokumentasi
│  └─ smoke.mjs                      # cek route utama
├─ supabase/migrations/           # 0001_init.sql, 0002_remove_overdue_status.sql
├─ data/eval/                        # 10 transkrip sintetis + label
├─ docs/                             # 00–21
└─ .github/workflows/ci.yml
```

## Aturan penempatan

1. **Logika domain di `features/`**, bukan di halaman. Halaman hanya membaca
   data dan merender.
2. **Semua mutasi lewat `actions.ts`.** Jangan menulis dari komponen.
3. **Semua akses data lewat `lib/db.ts`.** Tidak ada `fs` di tempat lain.
4. **Semua panggilan model lewat `lib/ai/router.ts`.** Jangan memanggil SDK
   langsung dari fitur.
5. **Tipe domain hanya di `lib/types.ts`.** Jangan mendefinisikan ulang bentuk
   tugas di komponen.
6. **Fungsi murni dipisah dari efek.** `policy.ts` tidak boleh menyentuh
   penyimpanan, email, atau waktu sekarang secara implisit; waktu selalu
   dikirim sebagai argumen.

## Konvensi

- Nama fungsi dan variabel: bahasa Inggris. Teks yang dilihat pengguna: bahasa
  Indonesia.
- Server action berakhiran `Action`; fungsi domain berakhiran kata kerja.
- Tanggal kalender selalu `YYYY-MM-DD` string; kejadian selalu ISO string.
- Uang tidak ada di aplikasi ini. Jangan menambahkan format mata uang.
- Komentar hanya untuk alasan yang tidak terbaca dari kode.

## Menambah fitur baru

1. Tambah tipe di `lib/types.ts`.
2. Tambah fungsi domain di `features/.../service.ts` atau `policy.ts`.
3. Tambah test di `tests/` untuk logika baru.
4. Tambah action di `app/actions.ts` bila perlu mutasi.
5. Tambah atau ubah halaman.
6. Perbarui dokumen yang relevan (`docs/`).

Tanpa langkah 3, perubahan dianggap belum selesai.
