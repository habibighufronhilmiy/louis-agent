# 11 Risiko & Mitigasi

## Teknis

**Adapter Supabase belum diuji ke proyek nyata.**
Dampak: kesalahan nama kolom atau tipe baru muncul saat deploy, bukan saat
pengembangan.
Mitigasi: buat proyek Supabase, jalankan `supabase/migrations/0001_init.sql`, dan
uji alur penuh (ekstraksi → gate 1 → penjadwal → gate 2 → anggota → audit) sebelum
20 Desember. JSON tetap tersedia sebagai jalur cadangan saat demo.

**Model tidak tersedia saat demo.**
Dampak: ekstraksi jatuh ke aturan deterministik; usulan lebih kasar.
Mitigasi: fallback memang dirancang sejak awal, keyakinan dibatasi 0,7, dan UI
menandainya. Skenario ini dilatih dalam latihan tanya jawab, bukan disembunyikan.

**Hasil ekstraksi buruk pada transkrip nyata.**
Dampak: usulan tidak berguna, juri melihat agen yang tidak bisa diandalkan.
Mitigasi: uji pada 3 transkrip nyata sebelum 20 Desember, catat hasil di
`docs/16`. Kalau presisi rendah, perketat prompt dan tambah contoh, bukan
menurunkan pemeriksaan.

**Email masuk spam atau Resend tidak aktif.**
Dampak: demo terlihat gagal padahal logikanya benar.
Mitigasi: inbox aplikasi adalah sumber kebenaran; email hanya notifikasi. Saat
demo, tunjukkan perubahan status dan audit, bukan kotak masuk email.

**Cron tidak berjalan saat live demo.**
Dampak: tidak ada usulan baru yang muncul.
Mitigasi: tombol "Jalankan penjadwal" di `/approvals`, dengan opsi mengabaikan
jam kerja. Tidak bergantung pada jadwal Vercel.

**Bug zona waktu.**
Dampak: tenggat mundur sehari, eskalasi terlalu cepat.
Mitigasi: satu helper `src/lib/date.ts` untuk semua tanggal lokal, ditutup test.
Jangan memakai `toISOString()` untuk tanggal kalender.

**Penulisan snapshot penuh di adapter Supabase.**
Dampak: `save()` pada `src/lib/db/supabase-store.ts` masih melakukan upsert
seluruh baris dan menghapus baris yang hilang dalam beberapa kueri (belum
atomik per entitas). Aman untuk skala puluhan baris, tetapi berisiko bentrok
tulis (*lost update*) bila ada dua penulis bersamaan atau data membesar.
Mitigasi: `mutate()` menyerialkan penulisan dalam satu proses, dan bentrok
`approvals_pending_unique` (23505) sudah ditangani. Untuk skala produksi
multi-instance, pecah menjadi repository atau RPC per entitas.

**Ruang rapat online Jitsi publik terbuka bagi pemegang tautan.**
Dampak: peserta tak diundang yang mendapat tautan bisa bergabung.
Mitigasi: kode ruang acak 12 karakter base64url, tautan hanya tampil di halaman
rapat dan undangan; untuk kebutuhan rahasia gunakan ruang ber-otorisasi. Undangan
email bergantung pada Brevo — tanpa kunci, PM membagikan tautan manual dan UI
menampilkannya jujur.

## Produk

**Terlalu banyak fitur, tidak ada yang tuntas.**
Mitigasi: daftar "di luar lingkup" di `docs/01` dianggap mengikat. Tambahan hanya
boleh masuk setelah video direkam.

**Juri menganggap ini aplikasi tugas biasa.**
Mitigasi: di 90 detik pertama video, tunjukkan dua hal yang tidak bisa dilakukan
aplikasi tugas: kutipan wajib dari transkrip dan usulan eskalasi yang menunggu
persetujuan.

**Nilai dampak tidak terukur.**
Mitigasi: jalankan pilot dua tim selama satu minggu untuk mendapatkan baseline,
lalu bandingkan tingkat penyelesaian. Kalau tidak sempat, tulis dengan jujur
bahwa angka masih rencana pengukuran, bukan klaim.

## Kompetisi

**Tenggat 6 Januari bertabrakan dengan libur akhir tahun.**
Mitigasi: milestone 17–23 Desember dikunci; kalau meleset, potong fitur, bukan
tanggal.

**Aturan orisinalitas.**
Mitigasi: repo ini dibangun khusus untuk Tech League 2026 dengan riwayat commit
yang dapat ditelusuri sejak awal. Deklarasikan penggunaan alat bantu AI di Surat
Pernyataan Orisinalitas sesuai ketentuan, dan pastikan tidak ada kode, dataset,
atau aset pihak lain tanpa lisensi.

**Ketergantungan pada satu orang.**
Mitigasi: review silang wajib. Setiap orang harus bisa menjalankan aplikasi dan
menjelaskan bagiannya sendiri.

**Pertanyaan teknis yang tidak bisa dijawab.**
Mitigasi: `docs/15` berisi daftar pertanyaan yang paling mungkin muncul beserta
jawaban singkat. Latihan minimal dua kali dengan penanya bergantian.
