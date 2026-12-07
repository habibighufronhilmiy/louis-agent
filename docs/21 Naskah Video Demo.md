# 21 Naskah Video Demo

Durasi target: 150 detik. Satu take, tanpa potongan, minimal 720p. Tidak perlu
narasu suara; teks di layar sudah cukup. Rekam versi yang sama dengan URL
deployment.

## Persiapan sebelum merekam

1. `npm run seed`, lalu jalankan server dan buka di jendela lebar 1440 px.
2. Pastikan ada tugas yang lewat tenggat (seed menghitung relatif hari ini).
3. Buka tiga tab berurutan: `/approvals`, `/meetings/new`, `/audit`.
4. Siapkan transkrip contoh yang pendek (±12 baris) dan satu tugas yang macet.
5. Matikan notifikasi sistem. Perbesar font browser ke 110%.

## Naskah

**0:00–0:12 — Masalah.**
Layar: `/today` atau dasbor dengan satu tugas lewat tenggat 5 hari.
Teks di layar: "Rapat selesai. Tugas ditulis. Tidak ada yang menagih."
Narasi (opsional): "Tugas ini sudah lewat tenggat lima hari. Semua orang tahu,
tidak ada yang bertindak."

**0:12–0:30 — Transkrip masuk.**
Layar: `/meetings/new`, tempel transkrip, simpan.
Teks: "Satu transkrip. Bukan satu aplikasi baru untuk tim."
Aksi: klik **Simpan dan ekstrak**.

**0:30–1:00 — Agen bekerja.**
Layar: halaman rapat, klik **Jalankan Louis**, lalu buka **Jejak agen**.
Teks: "Empat tool dipanggil: ekstraksi, pencarian pemilik, cek kalender, deteksi tugas berulang."
Tunjukkan dua baris trace dengan hasil yang berbeda.

**1:00–1:30 — Gerbang 1.**
Layar: daftar usulan. Sorot kutipan dan chip keyakinan.
Teks: "Setiap usulan membawa kalimat aslinya. Kalau kutipannya tidak cocok, usulan dibuang."
Aksi: buang satu usulan, ubah pemilik satu, setujui sisanya.

**1:30–2:00 — Gerbang 2.**
Layar: `/approvals`, klik **Jalankan penjadwal** (centang abaikan jam kerja bila
perlu).
Teks: "Louis menyusun pengingat dan eskalasi. Tidak ada yang dikirim sebelum disetujui."
Aksi: buka satu usulan, tunjukkan isi pesan yang bisa diedit, setujui satu, tolak
satu.

**2:00–2:20 — Anggota.**
Layar: `/t/<token>` di jendela sempit (atau ponsel).
Teks: "Anggota menerima satu tautan. Selesai wajib dengan bukti."
Aksi: isi bukti, tekan **Selesai**.

**2:20–2:30 — Bukti dan penutup.**
Layar: `/audit`, tunjukkan tiga kejadian berurutan: usul, disetujui, ditutup.
Teks: "Semua keputusan punya jejak. Agen mengusulkan, manusia memutuskan."

## Yang wajib terlihat, bukan sekadar disebut

- Tool call nyata di panel jejak agen.
- Kutipan transkrip di setiap usulan.
- Satu usulan yang ditolak atau dibuang (menunjukkan manusia benar-benar memeriksa).
- Tautan anggota yang membuka tugas spesifik.
- Minimal tiga baris audit dengan aktor berbeda (`louis` dan manusia).

## Kalau rekaman gagal di tengah

Jangan menyunting. Ulangi dari awal. Video yang dipotong akan dinilai sebagai
pelanggaran ketentuan rekaman satu take. Siapkan skrip ini di layar kedua supaya
pengambilan ulang cepat.

## Setelah merekam

- Unggah ke YouTube (unlisted) atau Google Drive (anyone with the link).
- Uji tautan di mode incognito.
- Simpan berkas asli sebagai cadangan untuk sesi final.
- Tempel tautan di Dashboard Peserta sebelum 6 Januari 2027 pukul 23.59 WIB.

## Kalimat penutup untuk poster

"Louis — rapat selesai, tindak lanjut jalan. Setiap pengingat menunggu
persetujuan manusia."
