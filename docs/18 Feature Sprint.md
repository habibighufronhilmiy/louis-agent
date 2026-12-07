# 18 Feature Sprint

Backlog setelah versi kompetisi dibekukan. Urutannya berdasarkan nilai, bukan
kemudahan.

## Sprint 1 — produksi (wajib sebelum dipakai nyata)

- Migrasi penyimpanan ke Supabase: kode dan SQL selesai, sisa uji ke proyek nyata.
- Login PM dengan magic link; peran PM dan anggota.
- Otorisasi per rapat: PM hanya melihat rapat miliknya.
- Rate limit pada ekstraksi (mis. 10 rapat per jam per pengguna).
- Penyimpanan transkrip terpisah dengan masa simpan 90 hari.

Perkiraan: 6–8 hari.

## Sprint 2 — masukan yang lebih kaya

- Unggah audio, transkripsi dengan Whisper, lalu masuk ke alur yang sama.
- Tempel tautan rekaman (Drive/Zoom) sebagai ganti berkas.
- Penyaringan nama sebelum transkrip dikirim ke model (ganti dengan inisial,
  kembalikan setelah keluaran).
- Editor transkrip sederhana sebelum ekstraksi.

Perkiraan: 5 hari. Berisiko karena menambah durasi dan titik gagal.

## Sprint 3 — penagihan yang lebih manusiawi

- Jadwal pengingat bisa diubah per tugas (bukan hanya global).
- Snooze satu tugas tanpa mengubah tenggat.
- Template pesan per klien (formal/santai).
- Eskalasi dua tingkat: atasan, lalu kepala proyek.
- Ringkasan mingguan otomatis untuk PM (jumlah selesai, macet, berulang).

Perkiraan: 4 hari.

## Sprint 4 — integrasi

- Kalender untuk memeriksa hari libur nasional dan cuti anggota.
- Bot Telegram untuk anggota yang tidak membuka email.
- Webhook keluar saat tugas selesai (untuk masuk ke alat lain).
- Impor direktori orang dari Google Workspace/CSV.

Perkiraan: 4 hari. Setiap integrasi menambah izin dan biaya perawatan; kerjakan
hanya kalau pengguna nyata memintanya.

## Sprint 5 — mutu agen

- Skrip evaluasi otomatis (`docs/16`) dijalankan di CI dengan 10 transkrip.
- Riwayat versi prompt: setiap perubahan disertai hasil evaluasi.
- Deteksi kontradiksi antar tugas (dua orang ditugaskan hal yang sama).
- Usulan penggabungan tugas duplikat, bukan hanya penandaan.
- Penjelasan alasan per usulan dalam satu kalimat yang bisa dibaca PM.

Perkiraan: 5 hari.

## Yang sengaja tidak dikerjakan

- Aplikasi mobile native: tidak ada kebutuhan yang tidak terpenuhi oleh halaman
  responsif.
- Kanban board: bukan masalah yang diselesaikan produk ini.
- Chat di dalam aplikasi: menambah kanal, bukan mengurangi pekerjaan.
- Analitik tim individual: berisiko jadi alat pengawasan, bukan alat bantu.

## Kriteria sebelum menambah fitur

1. Menyelesaikan bagian alur yang sudah ada, atau membuka alur baru?
   Kalau keduanya tidak, jangan.
2. Butuh perubahan aturan AI? Kalau ya, `docs/05` dan `docs/17` wajib diperbarui.
3. Bisa diuji tanpa layanan eksternal? Kalau tidak, siapkan fallback.
