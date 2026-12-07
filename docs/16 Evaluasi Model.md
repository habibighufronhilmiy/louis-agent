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
2. Untuk tiap transkrip uji: buat rapat, jalankan Louis, catat usulan yang muncul
   (sebelum disetujui), bandingkan dengan label.
3. Simpan hasil mentah di `data/eval/hasil-YYYY-MM-DD.json` (belum ada; buat saat
   evaluasi pertama).
4. Tulis ringkasan dan confusion matrix di dokumen ini.

Otomasi (setelah evaluasi manual pertama): skrip `scripts/eval-extraction.mjs`
yang memanggil `runExtraction` langsung pada berkas transkrip dan membandingkan
hasilnya dengan label.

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
