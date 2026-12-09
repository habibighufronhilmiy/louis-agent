# Draf bagian F — Dampak dan Keberlanjutan

Untuk ditempel ke proposal (bagian F), target ±1 halaman (Times New Roman 12,
spasi 1,5). Bagian bertanda `[isi ...]` wajib berasal dari pengukuran pilot
nyata sebelum berkas final dikunci; **jangan diganti dengan angka karangan**.

## F.1 Tolok ukur keberhasilan

Dampak Louis diukur lewat empat indikator operasional yang langsung mencerminkan
masalah tindak lanjut rapat (`docs/01`):

1. **Tingkat penyelesaian tugas dalam 7 hari** — persentase komitmen rapat yang
   ditutup dengan bukti dalam tujuh hari sejak disetujui di Gerbang 1.
2. **Waktu PM untuk menagih per minggu** — total waktu yang dihabiskan project
   manager untuk memeriksa progres dan mengirim pengingat manual.
3. **Jumlah tugas berulang yang tertangkap** — komitmen lama yang terdeteksi
   kemiripannya (`tasks.similar`) sebelum rapat berikutnya dimulai.
4. **Rasio usulan yang dibuang di Gerbang 1** — menjaga relevansi ekstraksi
   tanpa menghilangkan peran pengawasan manusia (rasio diharapkan rendah, namun
   tidak nol karena nol menandakan reviewer tidak benar-benar memeriksa).

## F.2 Metode pengukuran dampak

Pengukuran dilakukan melalui uji coba (*pilot*) terhadap **dua tim** selama dua
pekan berurutan:

- **Minggu 1 (baseline tanpa Louis):** mencatat seluruh *action item* dari rapat
  rutin, waktu yang dipakai PM untuk menagih, dan persentase tugas yang tuntas
  dalam 7 hari.
- **Minggu 2 (memakai Louis):** menjalankan alur penuh dari transkrip, Gerbang 1,
  penjadwal harian, Gerbang 2, hingga penutupan lewat tautan bertoken, lalu
  membandingkan keempat indikator terhadap Minggu 1.

> Catatan pengisian final: `[isi tanggal pelaksanaan pilot, jumlah rapat yang
> diamati, serta perbandingan hasil Minggu 1 dan Minggu 2 di sini; bila pilot
> belum selesai sebelum tenggat, pertahankan sebagai protokol pengukuran tanpa
> menyisipkan angka perkiraan]`.

## F.3 Potensi implementasi

Karena anggota tim tidak perlu membuat akun atau mengunduh aplikasi baru—cukup
membuka satu tautan bertoken untuk menandai selesai dengan bukti, terhambat,
atau meminta perpanjangan—hambatan adopsi Louis tetap rendah pada berbagai tipe
organisasi:

- **Agensi digital kecil (15–40 orang):** segmen utama dengan 8–15 rapat klien
  per minggu dan banyak utas komitmen paralel.
- **Tim produk dan operasional internal:** tim lintas fungsi dengan rapat sprint
  atau sinkronisasi mingguan yang membutuhkan jejak audit keputusan.
- **Sekretariat organisasi dan unit kerja kampus:** kepanitiaan atau organisasi
  yang sering kehilangan tindak lanjut antarrapat karena pergantian penanggung
  jawab.

Dari sisi biaya operasional, arsitektur Louis memanggil model bahasa maksimal
satu kali per rapat (dengan batas 12.000 karakter) dan memakai model ringan
(`Gemini Flash Lite`) serta fallback deterministik, sehingga biaya pemakaian
tetap rendah dan dapat diprediksi.

## F.4 Rencana keberlanjutan pasca-lomba

Setelah versi kompetisi dibekukan, pengembangan diarahkan sesuai backlog pada
`docs/18 Feature Sprint.md` dalam empat tahap prioritas:

1. **Kesiapan produksi multi-pengguna:** autentikasi PM (magic link), otorisasi
   per rapat, penulisan Supabase Postgres secara atomik per perubahan, *rate
   limiting* ekstraksi, serta retensi transkrip 90 hari.
2. **Masukan lebih kaya dan privasi:** unggah audio dengan transkripsi otomatis
   (Whisper) dan penyaringan nama peserta sebelum transkrip dikirim ke model.
3. **Penagihan adaptif dan integrasi:** jadwal pengingat per tugas, *snooze*,
   pemeriksaan hari libur nasional/cuti melalui kalender, serta kanal notifikasi
   tambahan (seperti Telegram) bila dibutuhkan pengguna nyata.
4. **Mutu agen berkelanjutan:** menjalankan evaluasi ekstraksi otomatis di CI
   setiap perubahan prompt, mencatat versi prompt beserta metriknya, dan
   mendeteksi kontradiksi antartugas.
