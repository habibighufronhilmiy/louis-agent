# Draf bagian B — Latar Belakang Masalah

Untuk ditempel ke proposal (bagian B), target ±1 halaman (Times New Roman 12,
spasi 1,5). Bagian bertanda `[isi ...]` wajib dilengkapi dari hasil wawancara
nyata sebelum berkas final dikunci; **jangan diganti dengan angka karangan**.

## B.1 Situasi dan akar masalah

Setiap pekan, rapat koordinasi menghasilkan puluhan komitmen kerja yang sudah
disepakati bersama, lengkap dengan penanggung jawab dan tenggatnya. Komitmen
tersebut umumnya berhenti sebagai baris teks di dokumen notulen atau pesan
singkat, tanpa mekanisme penagihan yang konsisten setelah rapat ditutup.
Akibatnya, sebagian tugas tidak pernah dikerjakan, sebagian lainnya terlambat
tanpa diketahui lebih awal, dan rapat pekan berikutnya habis untuk mengulang
pembahasan yang sama. Aplikasi manajemen tugas konvensional belum menyelesaikan
celah ini karena perannya berhenti pada penyimpanan daftar pekerjaan; pekerjaan
mengingat, memeriksa progres, menagih pemilik tugas, dan menaikkan hambatan ke
atasan tetap sepenuhnya ditanggung secara manual oleh manusia.

## B.2 Pihak yang terdampak

Permasalahan ini paling terasa pada **project manager (PM) di agensi digital
berukuran 15–40 orang** yang rata-rata memimpin **8–15 rapat klien per minggu**.
Pada beban rapat seperti ini, satu PM harus melacak puluhan komitmen paralel
lintas klien dan lintas anggota tim. Ketika tindak lanjut dilakukan manual lewat
pesan satu per satu, PM kehilangan waktu kerja produktif sekaligus menghadapi
risiko human error berupa tugas yang luput ditagih atau justru ditagih berulang
di luar jam kerja. Di sisi lain, mewajibkan seluruh anggota tim membuka aplikasi
manajemen proyek baru untuk memperbarui status sering menimbulkan hambatan
adopsi. Oleh karena itu, dibutuhkan kolaborasi manusia–AI di mana agen
menjalankan pemantauan rutin secara terukur, sementara manusia tetap memegang
kendali atas setiap keputusan yang menyentuh orang lain.

## B.3 Bukti lapangan dan rencana pengukuran awal

Sebagai validasi langsung terhadap masalah di atas, tim menyusun wawancara
singkat terstruktur kepada **2–3 project manager** dari agensi digital kecil
sebelum tahap finalisasi karya. Tiga indikator baseline yang digali meliputi:

1. Jumlah *action item* rapat yang terlewat atau melewati tenggat dalam satu
   bulan terakhir.
2. Mekanisme penagihan yang saat ini digunakan (pesan instan manual, email, atau
   pengecekan pada rapat berikutnya).
3. Estimasi waktu PM per minggu yang habis khusus untuk menagih status tindak
   lanjut.

> Catatan pengisian final: `[isi ringkasan temuan 2–3 wawancara PM beserta tanggal
> pelaksanaan di sini; bila belum terlaksana sebelum tenggat, pertahankan paragraf
> di atas sebagai rencana validasi baseline tanpa menambahkan angka perkiraan]`.

Selama tahap pengembangan dan pengujian teknis untuk kompetisi, seluruh evaluasi
ekstraksi (15 transkrip sintetis di `data/eval/`) dan skenario demo
(`src/lib/seed.ts`) menggunakan data sintetis untuk menjaga privasi dan
memastikan tidak ada data pribadi atau transkrip klien nyata yang masuk ke
repositori.

## B.4 Batasan ruang lingkup

Ruang lingkup permasalahan yang diselesaikan oleh Louis dibatasi secara tegas
pada **alur tindak lanjut pascarapat**: menyaring komitmen dari transkrip teks
dengan bukti kutipan asli, memverifikasi tugas sebelum aktif (Gerbang 1),
menjadwalkan usulan pengingat dan eskalasi berdasarkan aturan deterministik yang
menunggu persetujuan manusia (Gerbang 2), serta menyediakan tautan bertoken agar
anggota dapat menutup tugas dengan bukti tanpa perlu membuat akun baru. Louis
sengaja tidak dirancang sebagai platform manajemen proyek menyeluruh—fitur
seperti papan kanban, ruang obrolan internal, transkripsi audio otomatis, dan
integrasi kalender libur nasional berada di luar cakupan versi kompetisi ini.
