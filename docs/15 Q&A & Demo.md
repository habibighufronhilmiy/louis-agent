# 15 Q&A & Demo

## Bukti bahwa ini agen, bukan chatbot

Tiga hal yang harus ditunjukkan, bukan dijelaskan:

1. **Tool call terlihat.** Halaman rapat menampilkan empat langkah: ekstraksi,
   `people.search`, `calendar.check`, `tasks.similar`, beserta masukannya.
2. **Aksi menyentuh sistem lain.** Menyetujui pengingat mengirim email dan
   mengubah status tugas di penyimpanan; bukan sekadar membalas teks.
3. **Keputusan berulang tanpa manusia.** Penjadwal berjalan harian dan
   menghasilkan usulan berbeda seiring waktu; status tugas berubah karena
   tenggat, bukan karena ada yang mengetik.

Kalimat singkat untuk juri: *"Model hanya dipakai untuk menyaring komitmen dari
teks. Sisanya kode: tanggal, pemilik, kapan menagih, dan kapan berhenti."*

## Pertanyaan yang paling mungkin muncul

**Kalau model salah membaca, apa yang terjadi?**
Setiap usulan wajib membawa kutipan. Kalau kutipan tidak ada di transkrip,
usulan dibuang sebelum masuk database. Kalau kutipan ada tapi tafsirnya salah,
manusia melihat kutipan itu di gerbang 1 dan bisa membuangnya.

**Kenapa tidak sekalian otomatis mengirim pengingat?**
Karena salah kirim lebih mahal daripada satu klik. Sistem yang menagih orang
lain harus bisa ditunjukkan alasannya. Karena itu ada gate 2 dan audit.

**Bagaimana mencegah agen menagih terus-menerus?**
Aturan frekuensi ada di kode: maksimal dua pengingat per tugas per tujuh hari,
hanya pada jam kerja `Asia/Jakarta` (09.00–17.00 WIB), eskalasi hanya setelah
lewat dua hari dan sudah diingatkan, serta ringkasan mingguan deterministik
setiap Senin WIB. Ada unit test untuk tiap aturan itu.

**Apa bedanya dengan Notion, ClickUp, atau Trello?**
Ketiganya menyimpan tugas. Tidak ada yang membaca transkrip, menolak usulan
tanpa bukti, dan menagih dengan aturan yang bisa diuji. Louis tidak menggantikan
alat catatan; ia menggantikan pekerjaan menagih.

**Kenapa tidak memakai framework agen seperti LangChain?**
Kebutuhannya satu loop pendek dengan empat tool dan kontrak keluaran ketat.
Menambah framework berarti menambah lapisan yang harus dijelaskan saat ditanya,
tanpa menambah kemampuan. Kalau nanti butuh banyak tool dan memori panjang, itu
pertimbangan ulang yang wajar.

**Bagaimana kalau transkripnya berisi data sensitif?**
Data kompetisi sintetis. Untuk penggunaan nyata, transkrip disaring sebelum
dikirim ke model dan ada persetujuan peserta. Ini batasan yang kami akui di
dokumen, bukan yang kami sembunyikan.

**Berapa biayanya per rapat?**
Satu permintaan model per rapat, transkrip dipotong 12.000 karakter. Dengan
model Lite, masih di dalam kuota gratis. Kalau model gagal, fallback tidak
memanggil API sama sekali.

**Apa yang terjadi kalau tidak ada internet saat demo?**
Ekstraksi memakai aturan deterministik, keyakinan dibatasi 0,7, dan semua
gerbang tetap berjalan. Kami sengaja mendesain jalur ini supaya demo tidak
bergantung pada satu layanan.

**Kenapa skor evaluasi bisa 1,000 semua?**
Kami terbuka bahwa 15 transkrip (26 tugas berlabel, 24 tenggat diharapkan) pada
`docs/16` adalah dataset sintetis untuk menghindari eksposur data klien nyata,
bukan klaim sempurna pada semua rapat nyata. Pada pengujian awal 8 Desember
(10 kasus), presisi dan recall masih `0,941` karena kasus pemilik ambigu dan
tanggal relatif; setelah perbaikan prompt dan penguncian `temperature: 0`,
seluruh metrik naik menjadi `1,000` pada pengujian 17 Desember. Evaluasi pada
transkrip nyata berizin dicatat terbuka sebagai pekerjaan pasca-lomba.

**Bagaimana keamanan tautan anggota dan akses pengelola?**
Token `/t/[token]` memakai HMAC-SHA256 (32 karakter, verifikasi
`timingSafeEqual`) dengan dua peran terpisah: `m` untuk pemilik tugas (hanya
boleh mengubah satu tugas terkait — tutup wajib bukti minimal 3 karakter,
lapor terhambat, atau minta perpanjangan 1–7 hari ke Gerbang 2) dan `v` untuk
atasan pada email eskalasi yang bersifat hanya-baca dan ditolak server bila
dipakai mengubah data. Mengubah satu karakter membuat token tidak valid. Untuk
halaman pengelola, autentikasi Supabase (Google & Email/Password) membedakan
peran `pm` dan `member`; seluruh aksi tulis dijaga `requirePmOrRedirect` dan
tetap menyediakan mode demo terbuka saat `NEXT_PUBLIC_SUPABASE_ANON_KEY` kosong.

**Apa yang belum selesai?**
Autentikasi Supabase, peran `pm`/`member`, pengiriman Brevo, ekspor CSV, PWA,
dan rapat online Jitsi sudah selesai di `dev` (menunggu rilis `dev` → `main`
dan verifikasi produksi). Yang belum dikerjakan untuk versi kompetisi ini
adalah penulisan Supabase yang atomik per entitas, isolasi multi-organisasi per
rapat, rate limit ekstraksi, retensi transkrip 90 hari, penyamaran PII,
transkripsi audio otomatis, kalender hari libur nasional, serta evaluasi model
pada transkrip nyata berizin (di luar dataset sintetis di `docs/16`). Semuanya
tercatat terbuka di `docs/00`, `docs/11`, `docs/13`, dan `docs/17`.

**Apa rencana setelah lomba?**
Isolasi multi-organisasi (otorisasi per rapat), penyimpanan Postgres yang
atomik per entitas, penyaringan PII dan retensi transkrip 90 hari, lalu
transkripsi audio otomatis dari rekaman rapat. Setelah itu baru integrasi
kalender untuk memeriksa hari libur nasional.

**Bagian mana yang paling sulit kalian kerjakan?**
Menentukan batas antara yang boleh diputuskan model dan yang harus kode. Awalnya
tergoda memakai model untuk tanggal dan pemilik; hasilnya tidak bisa diuji. Versi
sekarang memindahkan semua keputusan itu ke fungsi murni.

## Urutan demo 10 menit

1. (1 menit) Masalah: satu tugas yang terlewat dua minggu di rapat lama.
2. (2 menit) Tempel transkrip, jalankan Louis, tunjukkan jejak agen.
3. (2 menit) Gate 1: buang satu, ubah pemilik satu, setujui.
4. (2 menit) Jalankan penjadwal, tunjukkan dua usulan berbeda, setujui satu,
   tolak satu.
5. (1 menit) Buka tautan anggota, tandai terhambat, kembali ke audit.
6. (2 menit) Dasbor dan penutup: apa yang diukur, apa yang belum.

## Rencana cadangan

- Model gagal: lanjut dengan fallback, jangan minta waktu tambahan.
- Email gagal: tunjukkan banner galat jujur di halaman Persetujuan
  (`/approvals`) dan kejadian `send_failed` di `/audit` (usulan tetap `pending`
  dan status tugas tidak maju sehingga bisa dicoba ulang).
- Halaman lambat: pindah ke tab yang sudah dibuka sebelumnya.
- Semua gagal: putar video demo, lalu jawab pertanyaan dengan dokumen ini.

## Tiga hal yang harus dihafal

- Semua unit test otomatis, typecheck, dan build hijau di CI (lihat hasil `npm test` terbaru).
- Empat tool yang dipanggil agen.
- Dua gerbang manusia, nol pesan terkirim otomatis.
