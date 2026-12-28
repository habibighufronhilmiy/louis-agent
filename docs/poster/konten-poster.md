# Spesifikasi & Copywriting Poster Karya

Panduan lengkap untuk menyusun poster final di Figma/Canva agar selaras dengan
ketentuan lomba (`docs/10`) dan identitas desain Louis (`docs/08`). Seluruh
angka di dokumen ini sudah diverifikasi terhadap `docs/16` dan
`data/eval/results/hasil-2026-12-17.json` (siap diserahkan ke **Radit — `R6`**
untuk eksekusi desain `1080 × 1350 px`).

## 1. Spesifikasi teknis (`docs/10`)

- **Dimensi:** `1080 × 1350 px` (rasio `4:5`, portrait)
- **Format & ukuran:** PNG atau JPG, maksimal `5 MB`
- **Nama berkas final:** `SoftDev_NamaTim_NamaKetua_Poster.png` (atau `.jpg`)
- **Target QR code:** `https://louis-agent.vercel.app` (akses langsung tanpa login)

## 2. Identitas visual (`docs/08`)

Poster mengikuti bahasa desain antarmuka Louis yang tenang dan tegas: tanpa
serif, tanpa warna krem, tanpa gradien, tanpa bayangan berlapis, dan tanpa
ilustrasi dekoratif atau emoji.

| Elemen | Token | Nilai | Aturan pakai |
| --- | --- | --- | --- |
| Latar utama | `paper` | `#f2f3f0` | Latar kanvas poster |
| Header & blok penutup | `brand` | `#0e3b2e` | Bidang hijau gelap atas dan footer |
| Teks di atas header | `brandink` | `#e9f1ec` | Judul, tagline, identitas tim |
| Aksen sorotan | `lime` | `#cdf564` | **Hanya** di atas `#0e3b2e` (label/badge), tidak pernah di atas `#f2f3f0` |
| Panel tangkapan layar | `surface` | `#ffffff` | Bingkai tipis 1 px (`#d8dcd7`), sudut 4–6 px |
| Teks utama | `ink` | `#131917` | Judul bagian dan isi |
| Teks sekunder | `muted` | `#5b6460` | Keterangan gambar dan meta |
| Penanda aksi manusia | `flag` | `#b93d12` | Sorotan Gerbang 1 & Gerbang 2 |

**Tipografi:**
- **IBM Plex Sans** (400, 500, 600) untuk judul dan narasi pendek.
- **IBM Plex Mono** (400, 500) untuk angka evaluasi, nama tool, kutipan, dan URL.

## 3. Susunan blok tata letak (atas ke bawah)

### Blok 1 — Header (`#0e3b2e`, ±220 px)
- **Badge kecil (`#cdf564` latar / `#0e3b2e` teks):** `TECH LEAGUE 2026 · SOFTWARE DEVELOPMENT`
- **Judul karya:** `Louis — Agen Tindak Lanjut Rapat`
- **Subjudul / tagline:** `Rapat selesai, tindak lanjut jalan.`
- **Identitas tim (pojok kanan atas / baris bawah header):**
  `Tim [isi Nama Tim] · Habibi, Bryant, Radit, Rafli · [isi Asal Kampus]`

### Blok 2 — Masalah singkat (1 kolom, ±120 px)
- **Judul bagian:** `Masalah`
- **Copy (maksimal 2 kalimat):**
  > Rapat selesai, komitmen dicatat di notulen, lalu tidak ada yang menagih.
  > Aplikasi tugas biasa menyimpan daftar pekerjaan; Louis menagihnya sampai
  > selesai tanpa mengirim satu pun pesan otomatis tanpa persetujuan manusia.

### Blok 3 — Alur agen & dua gerbang manusia (±210 px)
Tampilkan diagram horizontal 4 tahap dengan garis tipis `#d8dcd7` dan sorotan
`#b93d12` pada dua titik keputusan manusia:

```text
[01 Transkrip] -> [02 Agen: 4 tool + kutipan wajib] -> [GERBANG 1: Review PM]
                                                             |
[04 Tutup dengan bukti + Audit] <- [GERBANG 2: Setujui kirim] <- [03 Penjadwal harian]
```

**Ringkasan aturan kunci (4 poin mono pendek):**
- `4 tool`: `transcript.extract_tasks`, `people.search`, `calendar.check`, `tasks.similar`
- `Kutipan wajib`: potongan persis transkrip ≥ 20 karakter; tidak cocok → dibuang
- `Aturan penagihan di kode`: maks. 2 pengingat / 7 hari, jam kerja 09.00–17.00 WIB, eskalasi +2 hari
- `Fallback deterministik`: tetap berjalan meski tanpa kunci API model

### Blok 4 — Visual antarmuka nyata (±470 px)
Gunakan tangkapan layar produksi terbaru di `docs/screenshots/` (tanpa data
pribadi nyata), masing-masing dengan keterangan satu baris:

1. **Utama (kiri / atas besar):** `docs/screenshots/jejak-agen.png`
   Keterangan: `Jejak 4 tool agen dan Gerbang 1 dengan kutipan sumber.`
2. **Pendukung 1 (kanan atas):** `docs/screenshots/persetujuan.png`
   Keterangan: `Gerbang 2: sunting pesan sebelum disetujui.`
3. **Pendukung 2 (kanan bawah):** `docs/screenshots/anggota.png`
   Keterangan: `Halaman anggota bertoken: selesai wajib bukti.`

*(Opsional bila ruang cukup: ganti/tambahkan `docs/screenshots/dasbor.png`.)*

### Blok 5 — Bukti terukur (`docs/16`, ±130 px)
Tampilkan angka nyata dari evaluasi terbaru **17 Des 2026**
(`data/eval/results/hasil-2026-12-17.json`, 15 transkrip sintetis, 26 tugas
berlabel, 24 tenggat diharapkan) — **jangan mengubah atau mengarang angka**:

- `1,000` Presisi & recall ekstraksi (`26/26` tugas cocok)
- `1,000` Akurasi pemilik (`26/26`)
- `1,000` Akurasi tanggal (`24/24`)
- `1,000` Kutipan sah (`0` halusinasi lolos)

*Catatan kaki kecil (11–12 px mono):* `Evaluasi pada 15 transkrip sintetis, 26 tugas berlabel (Gemini Flash Lite, temperature 0, 17 Des 2026).`

### Blok 6 — Footer, QR code & penutup (`#0e3b2e`, ±200 px)
- **Kiri (teks `#e9f1ec`):**
  - Kalimat penutup (`docs/21`): *"Louis — rapat selesai, tindak lanjut jalan. Setiap pengingat menunggu persetujuan manusia."*
  - Stack ringkas (mono): `Next.js 16 · TypeScript · Supabase + Auth · Brevo · Gemini + Fallback · Vercel`
  - Teks URL: `https://louis-agent.vercel.app`
- **Kanan (kotak putih `#ffffff`, minimal `150 × 150 px` dengan quiet zone):**
  - **QR code** menuju `https://louis-agent.vercel.app`
  - Label di bawah QR (`#cdf564` teks mono): `Coba demo tanpa login`

## 4. Checklist sebelum ekspor & unggah (`docs/10`)

- [x] Seluruh angka evaluasi diverifikasi terhadap `data/eval/results/hasil-2026-12-17.json` dan `docs/16` (Rafli — `F4`), siap dieksekusi oleh Radit (`R6`).
- [ ] Identitas tim (`Nama Tim`, nama lengkap anggota, kampus) sudah diisi menggantikan `[isi ...]`.
- [ ] Dimensi tepat `1080 × 1350 px` (rasio 4:5) dan ukuran berkas ≤ `5 MB`.
- [ ] Nama berkas mengikuti format `SoftDev_NamaTim_NamaKetua_Poster`.
- [ ] QR code dipindai langsung dari ponsel lain dan membuka `https://louis-agent.vercel.app` tanpa login.
- [ ] Semua tangkapan layar memakai versi desain produksi terbaru dan bebas data pribadi nyata.
- [ ] Tidak ada angka karangan atau istilah pemasaran berlebihan (`AI-powered`, `revolusioner`, `seamless`).
