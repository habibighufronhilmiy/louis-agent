# 02 PRD

## Tujuan produk

Membuat tindak lanjut rapat benar-benar dikerjakan, tanpa menambah beban
administratif pada project manager.

## Persona

**Dinda, project manager agensi digital.** Memimpin 6–10 rapat per minggu,
menulis notulen sendiri, menagih lewat chat pribadi. Keluhannya: tidak tahu
tugas mana yang macet sampai klien bertanya.

**Rani, anggota tim.** Menerima 3–5 permintaan per rapat. Tidak mau memasang
aplikasi baru; mau satu tautan yang jelas dan tombol yang tidak ambigu.

## Kebutuhan fungsional

**FR-01 Buat rapat.** PM menempelkan transkrip (minimal 40 karakter) dan judul.
Tanggal default hari ini.

**FR-02 Ekstraksi.** Sistem mengubah transkrip menjadi usulan tugas berisi
judul, pemilik, tenggat, prioritas, kutipan, dan skor keyakinan.

**FR-03 Pemeriksaan otomatis.** Setiap usulan diperiksa: kutipan harus ada di
transkrip (minimal 20 karakter setelah normalisasi); pemilik dicocokkan ke
direktori; tenggat lampau dan jatuh di akhir pekan ditandai; tugas yang mirip
tugas terbuka ditandai berulang.

**FR-04 Gerbang 1.** PM dapat mengubah judul, pemilik, dan tenggat, atau
membuang usulan. Tidak ada tugas aktif sebelum disetujui.

**FR-05 Tugas aktif.** Tugas yang disetujui punya status dan riwayat. Tugas
tanpa pemilik boleh disetujui tetapi tidak akan ditagih.

**FR-06 Penjadwalan.** Cron harian menentukan tugas mana yang perlu ditagih:
pengingat pertama H-1 atau saat tenggat lewat; eskalasi setelah lewat 2 hari dan
sudah pernah diingatkan; maksimal 2 pengingat per tugas per 7 hari; hanya di
dalam jam kerja.

**FR-07 Gerbang 2.** Setiap pengingat dan eskalasi muncul sebagai draft pesan
yang bisa diedit, disetujui, atau ditolak. Tidak ada pengiriman otomatis.

**FR-08 Halaman anggota.** Tautan bertoken menampilkan satu tugas. Anggota dapat
menandai selesai (wajib bukti), terhambat (memicu usul eskalasi), atau meminta
perpanjangan 3 hari.

**FR-09 Audit.** Setiap kejadian tercatat: aktor, waktu, alasan. Termasuk aksi
agen sebagai aktor tersendiri.

**FR-10 Jejak agen.** Halaman rapat menampilkan tool yang dipanggil, masukannya,
dan hasilnya.

## Kebutuhan non-fungsional

**NFR-01 Kejujuran keluaran.** Kutipan yang tidak cocok tidak boleh masuk
database. Model gagal berarti fallback deterministik, bukan tebakan.

**NFR-02 Keamanan tautan.** Token ditandatangani HMAC-SHA256; token yang diubah
ditolak. Tautan hanya mengubah satu tugas.

**NFR-03 Kinerja.** Ekstraksi maksimal 20 detik per model, total di bawah 45
detik. Halaman tanpa model di bawah 1 detik pada data demo.

**NFR-04 Aksesibilitas.** Fokus terlihat, label pada setiap input, tombol
menggunakan elemen `button`, kontras teks minimal 4,5:1.

**NFR-05 Privasi.** Data demo sintetis. Transkrip dikirim ke model pihak ketiga;
di produksi wajib ada persetujuan peserta rapat dan penyaringan nama.

**NFR-06 Biaya.** Satu ekstraksi memakai satu permintaan model. Tanpa kunci API,
biaya nol.

## Kriteria penerimaan

- Menempel transkrip contoh menghasilkan 3 usulan, semuanya dengan kutipan yang
  lolos pemeriksaan.
- Mengubah pemilik di gate 1 mengubah siapa yang ditagih.
- Menjalankan penjadwal di luar jam kerja tidak menghasilkan usulan, kecuali
  mode demo dicentang.
- Menekan "Setujui & kirim" menambah satu kejadian audit dan satu pengingat pada
  tugas.
- Menandai selesai tanpa bukti ditolak dengan pesan yang jelas.

## Di luar lingkup

Transkripsi audio, sinkronisasi kalender dua arah, bot pesan instan,
multi-organisasi dengan admin perusahaan/SSO, pembayaran, dan aplikasi mobile.
Workspace self-serve (siapa pun bisa mendaftar lalu membuat workspace sendiri
sebagai PM, datanya terisolasi per workspace) dan tautan rapat online ringan
(ruang Jitsi Meet publik + undangan `.ics` satu arah) termasuk fitur.
