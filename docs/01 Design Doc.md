# 01 Design Doc

## Ringkasan

Louis adalah agen yang mengubah transkrip rapat menjadi tugas yang punya pemilik
dan tenggat, lalu menagihnya sampai selesai. Yang membedakannya dari aplikasi
manajemen tugas: agennya berjalan berhari-hari, dan setiap aksi yang menyentuh
orang lain berhenti di gerbang persetujuan manusia.

## Masalah yang dipilih

Di agensi kecil, project manager mencatat action item di notulen lalu menagihnya
manual. Akibatnya: sebagian tidak pernah dikerjakan, sebagian terlambat tanpa
ada yang tahu, dan rapat berikutnya mengulang masalah yang sama. Aplikasi tugas
biasa tidak menolong karena tetap bergantung pada manusia untuk mengingat.

## Pengguna

Satu pelanggan utama: **project manager di agensi digital 15–40 orang**, dengan
8–15 rapat klien per minggu. Anggota tim hanya berinteraksi lewat satu tautan
per tugas; mereka tidak perlu akun.

## Prinsip desain

1. **Agen mengusulkan, manusia memutuskan.** Tidak ada pesan keluar tanpa
   persetujuan, tidak ada status tugas yang berubah karena model.
2. **Kutipan lebih penting daripada ringkasan.** Setiap usulan membawa potongan
   transkrip aslinya; tanpa itu, usulan dibuang.
3. **Aturan penagihan adalah kode, bukan prompt.** Frekuensi, jam kerja, dan
   ambang eskalasi bisa diuji dan dipertanggungjawabkan.
4. **Gagal dengan jujur.** Kalau model gagal atau kutipan tidak cocok, agen
   berhenti dan menandai, bukan mengarang.
5. **Satu alur, bukan banyak fitur.** Ekstraksi → review → tugas → tagih →
   tutup. Tidak ada modul yang tidak menopang alur itu.

## Lingkup

Masuk: tempel transkrip teks, ekstraksi usulan, review, penugasan, penagihan
terjadwal, eskalasi, halaman anggota bertoken, audit, jejak agen.

Tidak masuk (sengaja): transkripsi audio, integrasi Zoom/Meet, bot WhatsApp,
aplikasi mobile, autentikasi berlapis, kalender libur nasional, pembayaran.

## Alur inti

```
Transkrip -> ekstraksi + pemeriksaan -> draft
draft -> gerbang 1 -> tugas aktif
tugas aktif -> cron -> usulan tagih -> gerbang 2 -> email
email -> tautan bertoken -> selesai / terhambat / perpanjangan
semua langkah -> audit
```

## Layar utama

1. Dasbor: angka terbuka, lewat tenggat, menunggu persetujuan, tingkat selesai.
2. Rapat baru: tempel transkrip.
3. Review rapat: jejak agen + daftar usulan yang bisa diedit.
4. Persetujuan: draft pesan yang bisa diedit sebelum dikirim.
5. Tugas: semua yang pernah dijanjikan, dengan status.
6. Audit: kronologi aksi beserta aktornya.
7. Halaman anggota: satu tugas, tiga tombol, satu kolom bukti.

## Ukuran keberhasilan

- Tingkat penyelesaian tugas dalam 7 hari, dibanding baseline dua tim pilot
  selama satu minggu sebelum memakai Louis.
- Jumlah tugas berulang yang tertangkap sebelum rapat berikutnya.
- Rasio usulan yang dibuang di gate 1 (semakin rendah semakin baik, tapi bukan
  nol — nol berarti manusianya tidak memeriksa).
- Waktu PM untuk menagih per minggu.

## Batasan yang diakui

Model bahasa tidak dipakai untuk menghitung tanggal, memilih pemilik, atau
memutuskan kapan menagih. Semua itu kode deterministik. Model hanya menyaring
komitmen dari teks dan menyusun kalimat pesan.
