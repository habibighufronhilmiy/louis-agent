# 16 Evaluasi Model

## Tujuan

Membuktikan bahwa ekstraksi benar-benar bekerja, dan mengetahui di mana ia gagal.
Tanpa angka, klaim "agen bisa membaca rapat" hanya opini.

## Status saat ini

- Rantai model sudah dijalankan dengan kunci API (8 Des 2026) pada 10 transkrip
  sintetis.
- Jalur deterministik dan pemeriksaan kutipan sudah teruji lewat unit test.
- Hasil di bawah berasal dari run nyata; data mentahnya tersimpan di
  `data/eval/results/`.

## Dataset uji

Saat ini tersedia 15 transkrip sintetis (10 kasus awal yang sudah dievaluasi
pada 8 Des 2026 + 5 kasus tambahan untuk menguji penolakan, alih pemilik,
tenggat akhir pekan, laporan selesai, dan transkrip padat):

1. Rapat dengan komitmen jelas dan nama disebut.
2. Rapat dengan komitmen tanpa pemilik.
3. Rapat dengan tenggat relatif ("Jumat", "minggu depan").
4. Rapat yang seluruhnya diskusi, tanpa komitmen (uji presisi nol).
5. Rapat dengan satu komitmen yang diulang dua kali (uji deduplikasi).
6. Rapat dengan nama ambigu (dua orang bernama depan sama).
7. Rapat dengan tenggat yang sudah lewat.
8. Rapat berbahasa campur Indonesia–Inggris.
9. Rapat dengan kalimat bertanya yang mirip komitmen.
10. Rapat yang menyebut tugas berulang dari rapat sebelumnya.
11. Rapat dengan usulan yang ditolak/ditunda (uji false positive).
12. Rapat dengan pengalihan pemilik di tengah percakapan.
13. Rapat dengan tenggat akhir pekan dan tanggal eksplisit.
14. Rapat yang mencampur laporan tugas selesai dengan komitmen baru.
15. Rapat yang lebih panjang dengan obrolan ringan serta komitmen di awal,
    tengah, dan akhir.

Kasus 11–15 belum dijalankan terhadap model; jalankan ulang `npm run eval`
dengan `GEMINI_API_KEY` sebelum memperbarui tabel hasil di bawah.

Setiap transkrip diberi label manual: daftar tugas yang seharusnya muncul,
pemilik, dan tanggal.

## Metrik

| Metrik | Definisi | Target |
| --- | --- | --- |
| Presisi tugas | Tugas benar / semua tugas yang diusulkan | ≥ 0,80 |
| Recall tugas | Tugas benar / semua tugas berlabel | ≥ 0,70 |
| Kutipan sah | Usulan dengan kutipan lolos / semua usulan | 1,00 |
| Akurasi pemilik | Pemilik benar / tugas yang punya pemilik | ≥ 0,85 |
| Akurasi tanggal | Tanggal benar / tugas yang punya tenggat | ≥ 0,90 |
| Halusinasi | Tugas yang tidak ada di transkrip | 0 |

Kutipan sah dan halusinasi tidak punya target parsial: keduanya harus sempurna,
karena itu yang menjamin agen tidak mengarang.

## Cara menjalankan

1. Isi `GEMINI_API_KEY` di `.env.local`.
2. Jalankan:

   ```bash
   node --env-file=.env.local node_modules/vitest/vitest.mjs run tests/agent/eval-real.test.ts
   # atau: npm run eval   (kalau kunci sudah diekspor ke environment shell)
   ```

3. Hasil tercetak sebagai JSON dan disimpan otomatis di
   `data/eval/results/hasil-YYYY-MM-DD.json`.
4. Salin ringkasan ke tabel di bawah. Jangan mengarang angka.

Tanpa `GEMINI_API_KEY`, suite ini **dilewati** (`describe.skip`), sehingga
`npm test` dan CI tetap deterministik.

Metrik yang dihitung otomatis: presisi, recall, akurasi pemilik, akurasi
tanggal, dan persentase kutipan sah. Kecocokan judul memakai `title_contains`
dari label; kecocokan tanggal memakai tanggal acuan lokal (`toDateOnly(today)`)
lewat `tests/agent/eval-due.ts` untuk menerjemahkan frasa relatif ("Jumat",
"besok", "minggu depan", "akhir bulan", "next Monday") maupun tanggal eksplisit.

## Hasil

| Tanggal | Model | Presisi | Recall | Kutipan sah | Pemilik | Tanggal |
| --- | --- | --- | --- | --- | --- | --- |
| 8 Des 2026 | `gemini-3.5-flash-lite` (default) | 0,941 | 0,941 | 1,000 | 1,000 | tidak diukur otomatis |

Data mentah: `data/eval/results/hasil-2026-12-08.json`.
17 tugas berlabel, 17 diusulkan, 16 cocok. Semua usulan berasal dari model
(`source: gemini`), tidak ada yang jatuh ke fallback, dan tidak ada usulan yang
dibuang oleh pemeriksaan kutipan.

### Satu kegagalan yang ditemukan

Kasus `06-nama-ambigu.txt` (dua orang bernama "Rani", satu di antaranya tidak ada
di direktori): diharapkan 2 tugas, diusulkan 1. Model menggabungkan atau
membuang komitmen kedua alih-alih menyimpannya tanpa pemilik.

Penyebab yang paling mungkin: instruksi "owner_name hanya dari daftar peserta"
membuat model memilih melewatkan tugas yang pemiliknya tidak dikenali.

Perbaikan yang diusulkan (belum dikerjakan): tambahkan aturan eksplisit "kalau
pemilik tidak ada di daftar, tetap keluarkan tugas dengan owner_name null", lalu
jalankan ulang evaluasi. Ini menaikkan recall tanpa mengorbankan presisi, karena
pemilik tetap wajib dipilih manusia di gerbang 1.

### Yang belum diukur pada run 8 Des 2026

Run 8 Des 2026 (`hasil-2026-12-08.json`) dijalankan sebelum penghitungan
otomatis `akurasi_tanggal` ditambahkan di `tests/agent/eval-real.test.ts` dan
`tests/agent/eval-due.ts`, sehingga kolom tanggal pada baris 8 Des 2026 tetap
tertulis `tidak diukur otomatis`. Jangan menulis angka akurasi tanggal di
proposal sampai `npm run eval` dijalankan ulang dengan `GEMINI_API_KEY`.

## Pemetaan kegagalan

Isi setelah evaluasi: untuk setiap kesalahan, tulis apakah penyebabnya prompt,
pemotongan transkrip, pencocokan nama, atau tafsir tanggal. Perbaikan harus
menyasar penyebabnya, bukan menambah aturan baru tanpa alasan.

## Batasan yang sudah diketahui

- Transkrip panjang dipotong pada 12.000 karakter; komitmen di bagian akhir bisa
  hilang. Kalau ini terjadi pada data nyata, naikkan batas atau bagi per bagian.
- Nama depan yang sama tidak bisa dibedakan; sistem mengosongkan pemilik dan
  meminta manusia memilih.
- Tanggal tanpa tahun selalu dianggap tahun berjalan.
- Bahasa daerah dan singkatan lokal belum diuji.
