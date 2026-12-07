# 20 Proposal Lomba

Kerangka mengikuti ketentuan guidebook (bagian A–I), dengan perkiraan jumlah
halaman. Total isi maksimal 10 halaman, di luar sampul, daftar pustaka, dan
lampiran.

## A. Sampul

Pakai template resmi. Isi: judul karya "Louis — Agen Tindak Lanjut Rapat",
nama tim, anggota, asal sekolah/kampus, dan tahun.

## B. Latar Belakang Masalah (±1 halaman)

Tuliskan, dalam urutan ini:

1. Satu paragraf situasi: rapat menghasilkan komitmen, komitmen ditulis di
   notulen, lalu tidak ada yang menagih.
2. Siapa yang terdampak: project manager di agensi digital 15–40 orang dengan
   8–15 rapat klien per minggu.
3. Bukti: hasil wawancara singkat dengan 2–3 PM (tanyakan berapa tugas yang
   terlewat dalam sebulan, bagaimana mereka menagih sekarang, berapa waktu yang
   habis). Kalau belum sempat, tulis sebagai rencana pengukuran, jangan
   mengarang angka.
4. Batasan ruang lingkup: hanya tindak lanjut rapat, bukan manajemen proyek
   menyeluruh.

## C. Solusi yang Ditawarkan (±1,5 halaman)

- Bentuk produk: aplikasi web, satu codebase, dua wajah (dashboard PM dan
  halaman anggota lewat tautan).
- Lima fitur utama: ekstraksi dengan kutipan wajib; review sebelum aktif;
  penagihan terjadwal; persetujuan sebelum kirim; halaman anggota dengan bukti.
- Keunggulan dibanding solusi eksisting: alat tugas menyimpan, Louis menagih;
  setiap usulan bisa dilacak ke kalimat asalnya; aturan penagihan bisa diuji.
- Pembagian peran: tabel tiga kolom — pekerjaan, agen, manusia. Contoh:
  menyaring komitmen (agen), memutuskan siapa pemilik (manusia), menghitung
  tenggat (kode), menyetujui pengiriman (manusia).

## D. Rancangan Teknis (±2,5 halaman)

1. Diagram arsitektur: browser → server action → `runExtraction` → model/fallback
   → penyimpanan; cron → penjadwal → usulan; manusia → email → halaman anggota.
   Pakai diagram dari `docs/03`.
2. Alur pengguna dan interaksi agen: state machine dari `draft` sampai `done`,
   dengan dua gerbang ditandai.
3. Spesifikasi integrasi AI: model dan versi, rantai fallback, kontrak JSON,
   empat tool, aturan keyakinan, penjaga kutipan. Ringkas dari `docs/05`; jangan
   menyalin seluruh dokumen.
4. Tech stack dengan versi dan library utama: ambil dari `package.json` dan
   `docs/12` (sertakan lisensi).

## E. Rencana Pengerjaan (±1 halaman)

- Pembagian peran teknis: Habibi (agen), Bryant (backend/infra), Radit
  (frontend), Rafli (data/QA/materi).
- Jadwal: 7–9 Des administrasi; 10–16 fondasi; 17–23 inti; 24–30 penagihan;
  31 Des–3 Jan pematangan; 4–6 Jan pengumpulan.
- Risiko utama dan mitigasi: ringkas dua saja (penyimpanan produksi, ketergantungan
  model).

## F. Dampak dan Keberlanjutan (±1 halaman)

- Tolok ukur: tingkat penyelesaian tugas dalam 7 hari; waktu PM untuk menagih;
  jumlah tugas berulang yang tertangkap.
- Cara mengukur: pilot dua tim selama satu minggu untuk baseline, lalu
  bandingkan setelah memakai Louis. Tulis tanggal dan jumlah rapat yang diukur.
- Potensi implementasi: agensi digital, tim internal dengan rapat rutin, sekretariat
  organisasi.
- Rencana setelah lomba: Postgres, login, transkripsi audio, integrasi kalender
  (ringkas dari `docs/18`).

## G. Kesimpulan dan Saran (±0,5 halaman)

Ringkas solusi dalam tiga kalimat, lalu tulis batasan teknis yang diakui:
penyimpanan JSON, belum ada autentikasi, ekstraksi belum dievaluasi pada transkrip
nyata bila memang belum. Saran penyempurnaan: evaluasi otomatis dan penyaringan
nama sebelum transkrip dikirim ke model.

## H. Daftar Pustaka (maksimal 1 halaman, IEEE)

Minimal lima rujukan, misalnya:

1. Dokumentasi Next.js App Router.
2. Dokumentasi Vercel AI SDK.
3. Dokumentasi Google Gemini API.
4. Spesifikasi WCAG 2.2.
5. Panduan Tech League 2026.

Kutip sumber data atau standar yang benar-benar dipakai. Jangan mencantumkan
rujukan yang tidak dibaca.

## I. Lampiran (maksimal 5 halaman)

Wajib:

- 4 tangkapan layar: dasbor, jejak agen + gate 1, persetujuan, halaman anggota.
  Satu baris keterangan per gambar.
- 1 diagram teknis: ERD atau state machine.
- 1 potongan kode maksimal 10 baris, font monospace 10 pt. Pilihan yang
  menunjukkan inti: `decide()` dari `policy.ts` atau `isGrounded()`.

Tidak boleh ada narasi atau analisis di lampiran; itu tempatnya di bagian isi.

## Checklist format

- [ ] Times New Roman 14 judul, 12 isi, spasi 1,5, justified.
- [ ] Margin kiri 4 cm; atas, kanan, bawah 3 cm; A4 portrait.
- [ ] Isi ≤ 10 halaman; lampiran ≤ 5; daftar pustaka ≤ 1.
- [ ] Nama berkas `SoftDev_NamaTim_NamaKetua_Proposal.pdf`.
- [ ] Ukuran ≤ 10 MB.
- [ ] Semua gambar punya keterangan satu baris.
- [ ] Tidak ada data pribadi nyata di tangkapan layar.
