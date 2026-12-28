# Draf bagian G — Kesimpulan dan Saran

Untuk ditempel ke proposal (bagian G), target ±0,5 halaman (Times New Roman 12,
spasi 1,5). Seluruh angka bersumber langsung dari evaluasi nyata pada `docs/16`;
tidak ada angka karangan.

## G.1 Kesimpulan

Louis menjawab celah tindak lanjut pascarapat pada tim agensi digital kecil
dengan memisahkan peran AI dan kode secara tegas: model bahasa hanya menyaring
komitmen dari transkrip, sedangkan perhitungan tanggal, penentuan pemilik,
aturan penagihan, dan jejak audit dijalankan secara deterministik. Seluruh aksi
yang berdampak pada orang lain selalu melewati dua gerbang persetujuan manusia
(verifikasi usulan di Gerbang 1 dan persetujuan pengiriman di Gerbang 2),
sementara anggota tim cukup membuka satu tautan bertoken untuk menutup tugas
dengan bukti tanpa perlu memasang aplikasi baru. Hasil evaluasi pada 15
transkrip sintetis (26 tugas berlabel, 17 Desember 2026) menunjukkan peningkatan
dari run awal 8 Desember 2026 (10 kasus; presisi dan recall `0,941`) menjadi
presisi `1,000`, recall `1,000`, akurasi pemilik `1,000`, akurasi tanggal
`1,000`, dan kutipan sah `1,000` dengan nol usulan tanpa kutipan yang lolos.

## G.2 Batasan teknis yang diakui

Beberapa batasan tetap diakui secara terbuka pada versi kompetisi ini:

1. **Dataset evaluasi masih sintetis.** Pengujian baru mencakup 15 transkrip
   sintetis (`data/eval/`) dan belum diukur pada transkrip rapat klien nyata
   berskala besar maupun bahasa daerah/singkatan lokal.
2. **Penulisan penyimpanan belum atomik per baris.** Adapter Supabase Postgres
   saat ini menulis snapshot koleksi penuh sehingga lebih sesuai untuk volume
   tim kecil dengan satu penulis bersamaan.
3. **Masukan teks dan kalender dasar.** Transkripsi audio otomatis serta
   pengecekan hari libur nasional/cuti belum tersedia; jadwal kerja baru
   memeriksa jam kerja `Asia/Jakarta` dan akhir pekan.
4. **Mode demo terbuka.** Saat variabel autentikasi tidak dipasang pada
   lingkungan demo, aplikasi berjalan pada akun PM demo agar juri dapat
   mencoba alur secara langsung.

## G.3 Saran penyempurnaan

Untuk pengembangan pasca-lomba menuju penggunaan produksi skala lebih besar,
tim merekomendasikan tiga langkah prioritas:

1. **Evaluasi otomatis berkelanjutan pada data nyata berizin**, termasuk
   pencatatan versi prompt dan metriknya di CI setiap kali prompt diubah.
2. **Penyaringan data pribadi (*anonymization*) sebelum ekstraksi**, mengganti
   nama peserta dan entitas sensitif dengan penanda sementara sebelum transkrip
   dikirim ke layanan model pihak ketiga.
3. **Penulisan Postgres atomik per entitas serta integrasi hulu–hilir**,
   meliputi transaksi/RPC per tabel, transkripsi audio otomatis (Whisper), dan
   integrasi kalender kerja untuk hari libur nasional.
