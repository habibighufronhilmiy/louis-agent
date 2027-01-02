# 11 Risiko & Mitigasi

## Teknis

**Adapter Supabase pada proyek produksi (sudah teruji).**
Status: sudah diuji pada proyek Supabase nyata (8 & 10 Des 2026) termasuk
migrasi `0001`–`0005`, seed, CRUD, cron, Gerbang 2, dan halaman token. JSON
lokal tetap dipertahankan sebagai fallback pengembangan.

**Model tidak tersedia saat demo.**
Dampak: ekstraksi jatuh ke aturan deterministik; usulan lebih kasar.
Mitigasi: fallback memang dirancang sejak awal, keyakinan dibatasi 0,7, dan UI
menandainya. Skenario ini dilatih dalam latihan tanya jawab, bukan disembunyikan.

**Hasil ekstraksi pada transkrip nyata belum teruji.**
Status: evaluasi 15 transkrip sintetis (17 Des 2026, `docs/16`) mencapai `1,000`
di seluruh metrik setelah perbaikan prompt, tetapi belum mencakup transkrip
rapat klien nyata maupun bahasa daerah.
Mitigasi: gerbang manusia wajib memeriksa setiap usulan beserta kutipannya;
dataset nyata berizin ditambahkan pasca-lomba tanpa menurunkan ambang kutipan.

**Email masuk spam atau Brevo tidak aktif.**
Dampak: demo terlihat gagal padahal logikanya benar.
Mitigasi: halaman Persetujuan dan audit adalah sumber kebenaran; email lewat
Brevo hanya kanal notifikasi. Urutan kirim-dulu-baru-ubah-status mencegah tugas
tercatat `nudged` saat pengiriman gagal (`send_failed`), dan tanpa
`BREVO_API_KEY` mode demo tetap berjalan jujur (`queued`).

**Cron tidak berjalan saat live demo.**
Dampak: tidak ada usulan baru yang muncul.
Mitigasi: tombol "Jalankan penjadwal" di `/approvals`, dengan opsi mengabaikan
jam kerja. Tidak bergantung pada jadwal Vercel.

**Bug zona waktu.**
Dampak: tenggat mundur sehari, jam kerja atau eskalasi bergeser di server UTC.
Mitigasi: helper `src/lib/date.ts` (`toDateOnly`, `toDateOnlyInJakarta`) dan
`Intl.DateTimeFormat` zona `Asia/Jakarta` di `policy.ts` serta `digest.ts`,
ditutup test dengan instan UTC. Jangan memakai `toISOString()` untuk tanggal
kalender.

**Autentikasi dan mode demo terbuka.**
Dampak: saat `NEXT_PUBLIC_SUPABASE_ANON_KEY` dikosongkan untuk demo, sesi PM
demo aktif secara otomatis.
Mitigasi: di lingkungan ber-auth, `requirePm()` menolak seluruh aksi tulis dari
pengunjung tanpa sesi, peran `member`, atau anggota nonaktif (`active: false`);
tautan `/t/[token]` tetap terproteksi HMAC-SHA256 dan membedakan peran `m` vs
`v` (hanya baca).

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
