# 21 Naskah Video Demo

Durasi target: 150 detik (rentang ketentuan lomba: 90 detik–3 menit). Satu take,
tanpa potongan, minimal 720p. Tidak perlu narasi suara; teks di layar sudah
cukup. Rekam langsung dari versi produksi di `https://louis-agent.vercel.app`
(atau lokal dari commit yang sama persis dengan deployment).

## Persiapan sebelum merekam (`F4` + `H4`)

1. Pastikan data demo bersih dan segar (tidak ada rapat uji sisa atau data
   pribadi nyata; untuk lokal jalankan `npm run seed`, untuk produksi pastikan
   seed bersih dan sudah login sebagai akun PM uji bila Auth aktif).
2. Buka browser pada lebar jendela 1440 px dengan zoom 110% (tanpa bilah
   bookmark pribadi dan tanpa notifikasi sistem).
3. Pastikan ada tugas lewat tenggat (seed menghitung tanggal relatif hari ini).
4. Buka tab berurutan: `/` (dasbor), `/meetings/new?sample=1`, `/approvals`,
   `/tasks`, dan `/audit`.
5. Salin satu tautan anggota `/t/<token>` lewat tombol **Buka tautan anggota**
   di halaman `/tasks` untuk tugas terbuka dan buka di jendela sempit siap pakai
   agar perpindahan layar cepat tanpa mencari saat rekaman berjalan.
6. Bagi peran saat rekaman: Habibi mengoperasikan layar satu take (`H4`),
   Rafli memantau timer 150 detik, urutan tab, dan checklist elemen wajib (`F4`).

## Transkrip contoh siap pakai (10 baris)

Sudah tersedia lewat tombol **Isi contoh transkrip** di `/meetings/new?sample=1`
(bisa langsung dipakai tanpa mengetik ulang):

```text
Rapat koordinasi peluncuran katalog baru.

Dinda: Kita bagi tugas ya. Sinta, tolong susun struktur katalog dan copy halaman utama, paling lambat Jumat.
Sinta: Baik, saya susun strukturnya dan copy awal.
Dinda: Rani, kamu bandingkan harga lima kompetitor, selesai minggu depan.
Rani: Siap, saya kumpulkan minggu depan.
Dinda: Bagas, siapkan komponen galeri produk, tapi tunggu struktur dari Sinta dulu.
Bagas: Oke, kalau strukturnya Jumat, komponen saya mulai Senin.
Dinda: Dan tolong semua kirim laporan progres tiap Rabu sore.
Rani: Siap.
```

## Naskah (150 detik)

**0:00–0:12 — Masalah.**
Layar: `/` (dasbor) — tunjukkan alur empat tahap di bagian atas dan satu tugas
yang lewat tenggat 5 hari.
Teks di layar: "Rapat selesai. Tugas ditulis. Tidak ada yang menagih."
Narasi (opsional): "Tugas ini sudah lewat tenggat lima hari. Semua orang tahu,
tidak ada yang bertindak."

**0:12–0:30 — Transkrip masuk.**
Layar: `/meetings/new?sample=1` — isi judul rapat (mis. `Koordinasi katalog`),
tunjukkan transkrip sintetis yang sudah terisi.
Teks: "Satu transkrip. Bukan satu aplikasi baru untuk tim."
Aksi: klik **Simpan dan ekstrak** (mengarah ke `/meetings/<id>`).

**0:30–1:00 — Agen bekerja.**
Layar: halaman rapat `/meetings/<id>` — klik **Jalankan Louis** (tunjukkan
keadaan memuat `Memproses...`), lalu sorot panel **Jejak agen** yang terbuka
otomatis.
Teks: "Empat tool dipanggil: `transcript.extract_tasks`, `people.search`, `calendar.check`, `tasks.similar`."
Sorot minimal dua langkah trace yang memperlihatkan masukan dan keluaran nyata.

**1:00–1:30 — Gerbang 1.**
Layar: bagian **Gerbang 1** di halaman rapat yang sama. Sorot kutipan sumber
(blockquote) dan skor keyakinan tiap usulan.
Teks: "Setiap usulan membawa kalimat aslinya. Usulan tanpa kutipan cocok dibuang, dan keyakinan di bawah 60% tidak bisa disetujui massal."
Aksi: hilangkan centang pada satu usulan untuk membuang, ubah pemilik satu
usulan, centang kotak konfirmasi bila ada usulan di bawah 60%, lalu klik
**Setujui dan aktifkan**.

**1:30–2:00 — Gerbang 2.**
Layar: `/approvals` — centang **Abaikan jam kerja** (bila merekam di luar
09.00–17.00), lalu klik **Jalankan penjadwal**.
Teks: "Louis menyusun pengingat dan eskalasi beserta kutipan asalnya. Tidak ada yang dikirim sebelum disetujui."
Aksi: sorot kutipan sumber dan isi pesan yang bisa diedit, klik **Tolak** pada
satu usulan (tunjukkan banner tidak ada email terkirim), lalu klik **Setujui dan
kirim** pada satu usulan lain (tunjukkan banner hasil keputusan yang jujur).

**2:00–2:20 — Halaman anggota.**
Layar: `/t/<token>` di jendela sempit (lebar ponsel).
Teks: "Anggota cukup membuka satu tautan tanpa login. Menutup tugas wajib dengan bukti."
Aksi: isi kolom **Bukti atau catatan** (mis. `https://drive.test/hasil-revisi-copy`),
lalu tekan **Selesai**.

**2:20–2:30 — Audit dan penutup.**
Layar: `/audit` — tunjukkan urutan kejadian dari aktor berbeda (`louis`,
`Dinda Pratiwi`, dan pemilik tugas: usulan, disetujui, ditutup).
Teks: "Semua keputusan punya jejak. Agen mengusulkan, manusia memutuskan."

## Yang wajib terlihat, bukan sekadar disebut

- Empat tool call nyata pada panel **Jejak agen** di `/meetings/<id>`.
- Kutipan transkrip asli di setiap usulan pada Gerbang 1 dan Gerbang 2.
- Satu usulan yang dibuang di Gerbang 1 atau ditolak di Gerbang 2 (membuktikan
  manusia benar-benar memeriksa).
- Tautan anggota `/t/<token>` yang membuka satu tugas spesifik dan menutupnya
  dengan bukti.
- Minimal tiga baris audit di `/audit` dengan aktor berbeda (`louis` dan manusia).

## Kalau rekaman gagal di tengah

Jangan menyunting. Ulangi dari awal. Video yang dipotong melanggar ketentuan
rekaman satu take. Siapkan naskah ini di layar kedua supaya pengambilan ulang
cepat.

## Setelah merekam

- Unggah ke YouTube (unlisted) atau Google Drive (anyone with the link), aktif
  sampai minimal 19 Januari 2027.
- Uji tautan di mode incognito dari perangkat lain.
- Simpan berkas asli sebagai cadangan untuk sesi final.
- Tempel tautan di Dashboard Peserta sebelum 6 Januari 2027 pukul 23.59 WIB.

## Kalimat penutup untuk poster

"Louis — rapat selesai, tindak lanjut jalan. Setiap pengingat menunggu
persetujuan manusia."
