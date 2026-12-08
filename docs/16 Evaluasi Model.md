# 16 Evaluasi Model

## Tujuan

Membuktikan bahwa ekstraksi benar-benar bekerja, dan mengetahui di mana ia gagal.
Tanpa angka, klaim "agen bisa membaca rapat" hanya opini.

## Status saat ini

- Rantai model sudah terpasang, tetapi **belum dijalankan dengan kunci API**.
- Yang sudah teruji adalah jalur deterministik dan pemeriksaan kutipan (32 test).
- Bagian hasil di bawah ini masih kosong dan **tidak boleh diisi dengan karangan**.

## Dataset uji

Rencana: 10 transkrip sintetis, masing-masing 8–15 kalimat, mencakup:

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

Metrik yang dihitung otomatis: presisi, recall, akurasi pemilik, dan persentase
kutipan sah. Kecocokan judul memakai `title_contains` dari label; kecocokan
tanggal belum dinilai otomatis karena label memakai frasa relatif ("Jumat").

## Hasil

| Tanggal | Model | Presisi | Recall | Kutipan sah | Pemilik | Tanggal |
| --- | --- | --- | --- | --- | --- | --- |
| _belum dijalankan_ | | | | | | |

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
